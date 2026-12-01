import ExcelJS from "exceljs";
import mammoth from "mammoth";

/**
 * Lazy loads and initializes PDF.js worker.
 */
let pdfjsLibPromise = null;
async function getPdfJs() {
  if (!pdfjsLibPromise) {
    pdfjsLibPromise = (async () => {
      // Check if running in Node.js test environment vs browser
      if (typeof window === "undefined") {
        const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
        return pdfjs;
      }
      const [pdfjs, worker] = await Promise.all([
        import("pdfjs-dist"),
        import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
      ]);
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      return pdfjs;
    })();
  }
  return pdfjsLibPromise;
}

/**
 * Extracts raw text from a text-based PDF file.
 * @param {ArrayBuffer} arrayBuffer
 * @returns {Promise<string>}
 */
export async function extractTextFromPdf(arrayBuffer) {
  const pdfjs = await getPdfJs();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(arrayBuffer) });
  const doc = await loadingTask.promise;
  let fullText = "";

  try {
    for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
      const page = await doc.getPage(pageNum);
      const textContent = await page.getTextContent();
      
      // Group items by line based on vertical position (transform[5])
      const lineMap = new Map();
      textContent.items.forEach((item) => {
        if (!item.str) return;
        // Round vertical coordinate to group items on same line
        const y = Math.round(item.transform[5] / 4) * 4;
        if (!lineMap.has(y)) {
          lineMap.set(y, []);
        }
        lineMap.get(y).push({ x: item.transform[4], text: item.str });
      });

      // Sort lines top-to-bottom (higher y to lower y in PDF coordinate space)
      const sortedYs = Array.from(lineMap.keys()).sort((a, b) => b - a);
      const pageLines = sortedYs.map((y) => {
        const lineItems = lineMap.get(y).sort((a, b) => a.x - b.x);
        return lineItems.map((i) => i.text).join(" ").trim();
      });

      fullText += pageLines.join("\n") + "\n\n";
      page.cleanup();
    }
  } finally {
    await doc.destroy();
  }

  return fullText.trim();
}

/**
 * Extracts raw text from a Word document (.docx).
 * @param {ArrayBuffer} arrayBuffer
 * @returns {Promise<string>}
 */
export async function extractTextFromDocx(arrayBuffer) {
  const input = typeof Buffer !== "undefined"
    ? { buffer: Buffer.from(arrayBuffer) }
    : { arrayBuffer };
  const result = await mammoth.extractRawText(input);
  return (result.value || "").trim();
}

/**
 * Extracts structured questions or raw text from an Excel / CSV spreadsheet.
 * @param {ArrayBuffer} arrayBuffer
 * @returns {{ questions: Array<object>|null, rawText: string }}
 */
export async function extractDataFromSpreadsheet(arrayBuffer) {
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(arrayBuffer);
  } catch (err) {
    return { questions: [], rawText: "" };
  }
  const worksheet = workbook.worksheets[0];
  if (!worksheet) {
    return { questions: [], rawText: "" };
  }

  const rows = [];
  worksheet.eachRow({ includeEmpty: false }, (row) => {
    const vals = Array.isArray(row.values) ? row.values.slice(1) : [];
    rows.push(vals.map((v) => (v !== null && v !== undefined ? (typeof v === "object" && v.text ? v.text : String(v)) : "")));
  });

  if (!rows || rows.length === 0) {
    return { questions: [], rawText: "" };
  }

  // Generate plain text view of spreadsheet
  const rawText = rows
    .map((r) => (Array.isArray(r) ? r.filter(Boolean).join(" | ") : String(r)))
    .filter(Boolean)
    .join("\n");

  // Attempt columnar detection if header looks like a quiz/form sheet
  const headerRow = rows[0].map((cell) => String(cell).toLowerCase().trim());
  const questionColIndex = headerRow.findIndex((h) =>
    h.includes("question") || h.includes("prompt") || h.includes("query") || h === "q"
  );

  // If there's a Question column, parse row-by-row
  if (questionColIndex !== -1) {
    const typeColIndex = headerRow.findIndex((h) => h.includes("type"));
    const answerColIndex = headerRow.findIndex((h) =>
      h.includes("answer") || h.includes("correct") || h.includes("key")
    );
    const pointsColIndex = headerRow.findIndex((h) =>
      h.includes("point") || h.includes("mark") || h.includes("score")
    );
    const explanationColIndex = headerRow.findIndex((h) =>
      h.includes("explanation") || h.includes("hint") || h.includes("feedback")
    );

    // Look for option columns (e.g., Option A, Option B, A, B, C, D, etc.)
    const optionColIndices = [];
    headerRow.forEach((col, idx) => {
      if (
        (col.startsWith("option") || col.startsWith("opt") || /^[a-e]$/i.test(col)) &&
        idx !== questionColIndex &&
        idx !== answerColIndex
      ) {
        optionColIndices.push(idx);
      }
    });

    const parsedQuestions = [];
    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      if (!row || !row[questionColIndex]) continue;

      const questionText = String(row[questionColIndex]).trim();
      if (!questionText) continue;

      const options = optionColIndices
        .map((idx) => (row[idx] != null ? String(row[idx]).trim() : ""))
        .filter(Boolean);

      let detectedType = "text";
      if (typeColIndex !== -1 && row[typeColIndex]) {
        const typeStr = String(row[typeColIndex]).toLowerCase().trim();
        if (typeStr.includes("choice") || typeStr.includes("radio") || typeStr.includes("mcq")) {
          detectedType = "radio";
        } else if (typeStr.includes("check") || typeStr.includes("multi")) {
          detectedType = "checkbox";
        } else if (typeStr.includes("para") || typeStr.includes("area") || typeStr.includes("long")) {
          detectedType = "textarea";
        } else if (typeStr.includes("num")) {
          detectedType = "number";
        } else if (typeStr.includes("select") || typeStr.includes("drop")) {
          detectedType = "select";
        }
      } else if (options.length > 0) {
        detectedType = "radio";
      }

      let correctAnswer = "";
      if (answerColIndex !== -1 && row[answerColIndex] != null) {
        correctAnswer = String(row[answerColIndex]).trim();
      }

      const points = pointsColIndex !== -1 && !isNaN(Number(row[pointsColIndex]))
        ? Number(row[pointsColIndex])
        : 1;

      const explanation = explanationColIndex !== -1 && row[explanationColIndex]
        ? String(row[explanationColIndex]).trim()
        : "";

      parsedQuestions.push({
        id: `field_${Date.now()}_${Math.random().toString(36).substr(2, 7)}`,
        label: questionText,
        type: detectedType,
        options: options.length ? options : detectedType === "radio" || detectedType === "checkbox" ? ["Option 1", "Option 2"] : [],
        correctAnswer,
        points,
        explanation,
        required: true,
      });
    }

    if (parsedQuestions.length > 0) {
      return { questions: parsedQuestions, rawText };
    }
  }

  return { questions: null, rawText };
}

/**
 * Intelligent regex and heuristic parser to extract questions, options, and answer keys from plain text.
 * @param {string} rawText
 * @returns {Array<object>} list of normalized form fields
 */
export function parseQuestionsFromText(rawText) {
  if (!rawText || typeof rawText !== "string") return [];

  const rawLines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (rawLines.length === 0) return [];

  // Check if there is an isolated "Answer Key:" or "Answers:" section near the end of the text
  const { contentLines, externalAnswerMap } = extractExternalAnswerKey(rawLines);

  const questions = [];
  let currentQuestion = null;

  // Helper to strip bullets or list markers from start of string
  const stripBullets = (s) => s.replace(/^[•\-\*\u2022\u25E6\u25AA\u2013\u2014]\s*/, "").trim();

  // 1. Question starters: "Q:", "Q1:", "Question:", "Question 1:", "1.", "1)", "(1)", "[1]", "1 - "
  const questionRegex = /^(?:Q(?:uestion)?[\s\.\:]*(?:(\d+)[\.\:\)\-]?)?|(?:\((\d+)\))|(?:\[(\d+)\])|(?:(\d+)[\.\)\-]))\s*(.+)$/i;

  // 2. Option starters: "A)", "A.", "(A)", "[A]", "a)", "a."
  const optionRegex = /^(?:\(([A-Za-z])\)|\[([A-Za-z])\]|([A-Za-z])[\.\)])\s*(.+)$/;

  // 3. Answer starters: "Ans:", "Answer:", "Correct Answer:", "A:", "Solution:", "Key:"
  const answerRegex = /^(?:(?:Correct\s*(?:Answer)?|Answer|Ans|Solution|Key)\s*[:=\-\.]|A\s*[:=\-\.])\s*(.+)$/i;

  // 4. Points notation: "[2 points]", "(1 mark)", "[5 marks]", or standalone "Marks: 2" / "Points: 5"
  const pointsRegex = /(?:\[(\d+)\s*(?:points?|marks?|pts?)\]|\((\d+)\s*(?:points?|marks?|pts?)\)|^(?:marks?|points?|pts?)\s*[:=\-]\s*(\d+))/i;

  // 5. Explanation starters: "Explanation:", "Rationale:", "Note:", "Feedback:"
  const explanationRegex = /^(?:Explanation|Rationale|Note|Feedback)\s*[:=\-]\s*(.+)$/i;

  const finalizeQuestion = (q) => {
    if (!q) return;

    if (q.type === "separator") {
      questions.push(q);
      return;
    }

    if (!q.label) return;

    // Determine type
    if (q.options && q.options.length >= 2) {
      // Check if the "options" are actually sub-questions or multi-part descriptive tasks rather than multiple choice choices
      const looksLikeSubQuestions = q.options.some((opt) => {
        const text = typeof opt === "string" ? opt : opt.text || "";
        const lower = text.toLowerCase().trim();
        return (
          text.trim().endsWith("?") ||
          /^(?:what|why|who|where|when|which|how|define|name|list|state|give|calculate|describe|explain|derive|prove|draw|show)\b/i.test(lower)
        );
      });

      if (looksLikeSubQuestions) {
        // Multi-part descriptive question: Keep as text/textarea rather than converting to radio/mcq
        q.type = q.points >= 4 ? "textarea" : "text";
        const subPartsText = q.options
          .map((opt) => {
            const letter = typeof opt === "object" && opt.letter ? `(${opt.letter}) ` : "";
            const text = typeof opt === "string" ? opt : opt.text || "";
            return `${letter}${text}`;
          })
          .join("\n");
        q.label = `${q.label}\n${subPartsText}`;
        q.options = [];
      } else {
        // True Multiple choice or Checkbox
        const isMulti = q.correctAnswer && (q.correctAnswer.includes(",") || q.correctAnswer.includes("&"));
        q.type = isMulti ? "checkbox" : "radio";

        // If correctAnswer is just a letter like "A" or "B", resolve to the full option string if possible
        resolveAnswerLetterToOption(q);
      }
    } else {
      // Open ended: short answer vs paragraph vs number
      const lower = q.label.toLowerCase();
      if (
        lower.includes("explain") ||
        lower.includes("describe") ||
        lower.includes("discuss") ||
        lower.includes("elaborate") ||
        lower.includes("write an essay") ||
        lower.includes("difference between") ||
        lower.includes("when should") ||
        lower.includes("why can") ||
        lower.includes("how does") ||
        lower.includes("summary") ||
        q.label.length > 120 ||
        (q.correctAnswer && q.correctAnswer.length > 90)
      ) {
        q.type = "textarea";
      } else if (
        lower.startsWith("how many") ||
        lower.startsWith("calculate") ||
        lower.includes("numeric value") ||
        (q.correctAnswer && !isNaN(Number(q.correctAnswer.trim())))
      ) {
        q.type = "number";
      } else {
        q.type = "text";
      }
      q.options = [];
    }

    // Default points
    if (q.points === undefined || q.points === null) {
      q.points = 1;
    }

    questions.push(q);
  };

  for (let i = 0; i < contentLines.length; i++) {
    const rawLine = contentLines[i];
    const line = stripBullets(rawLine);

    // 1. Check for explicit Answer line
    const ansMatch = line.match(answerRegex);
    if (ansMatch && currentQuestion && currentQuestion.type !== "separator") {
      // Ensure we don't treat "A:" as an answer if the current question has options A, B, C...
      const isOptionA =
        /^A\s*[:=\-\.]/i.test(line) &&
        i < contentLines.length - 1 &&
        /^B\s*[:=\-\.]/i.test(stripBullets(contentLines[i + 1]));

      if (!isOptionA) {
        let rawAns = ansMatch[1].trim();
        const ptMatch = rawAns.match(pointsRegex);
        if (ptMatch) {
          currentQuestion.points = parseInt(ptMatch[1] || ptMatch[2], 10) || currentQuestion.points;
          rawAns = rawAns.replace(pointsRegex, "").trim();
        }
        currentQuestion.correctAnswer = rawAns;
        continue;
      }
    }

    // 2. Check for explicit Explanation / Note line
    const expMatch = line.match(explanationRegex);
    if (expMatch && currentQuestion && currentQuestion.type !== "separator") {
      currentQuestion.explanation = expMatch[1].trim();
      continue;
    }

    // 2b. Check for standalone Marks / Points line (e.g. "Marks: 2")
    const standalonePointsMatch = line.match(/^(?:marks?|points?|pts?)\s*[:=\-]?\s*(\d+)/i);
    if (standalonePointsMatch && currentQuestion && currentQuestion.type !== "separator") {
      currentQuestion.points = parseInt(standalonePointsMatch[1], 10) || currentQuestion.points;
      continue;
    }

    // 3. Check for Question start with marker ("Q:", "Q1:", "1.", "Question 1:", etc.)
    const qMatch = line.match(questionRegex);
    if (qMatch) {
      if (currentQuestion) {
        finalizeQuestion(currentQuestion);
      }

      const qNumber = qMatch[1] || qMatch[2] || qMatch[3] || qMatch[4];
      let questionPrompt = (qMatch[5] || qMatch[4] || "").trim();
      let points = 1;

      // Check for inline points in prompt e.g. "What is photosynthesis? [2 marks]"
      const ptMatch = questionPrompt.match(pointsRegex);
      if (ptMatch) {
        points = parseInt(ptMatch[1] || ptMatch[2], 10) || 1;
        questionPrompt = questionPrompt.replace(pointsRegex, "").trim();
      }

      currentQuestion = {
        id: `field_${Date.now()}_${Math.random().toString(36).substr(2, 7)}_${i}`,
        originalNumber: qNumber && !isNaN(Number(qNumber)) ? parseInt(qNumber, 10) : null,
        label: questionPrompt,
        type: "text",
        options: [],
        correctAnswer: "",
        points: points,
        explanation: "",
        required: true,
      };

      // Check if external answer map has an answer for this question number
      if (currentQuestion.originalNumber && externalAnswerMap[currentQuestion.originalNumber]) {
        currentQuestion.correctAnswer = externalAnswerMap[currentQuestion.originalNumber];
      }

      continue;
    }

    // 4. Check for Option line (if inside a question)
    const optMatch = line.match(optionRegex);
    if (optMatch && currentQuestion && currentQuestion.type !== "separator") {
      const optionLetter = optMatch[1] || optMatch[2] || optMatch[3];
      const optionText = optMatch[4].trim();

      currentQuestion.options.push({
        letter: optionLetter.toUpperCase(),
        text: optionText,
      });
      continue;
    }

    // 5. Check if this is an unnumbered question sentence (e.g. ends with '?' or starts with question word)
    const isQuestionSentence =
      line.endsWith("?") ||
      /^(?:what|why|who|where|when|which|how|define|name|list|state|give|calculate|describe|explain)\b/i.test(line);

    if (isQuestionSentence) {
      if (currentQuestion) {
        finalizeQuestion(currentQuestion);
      }

      let prompt = line;
      let points = 1;
      const ptMatch = prompt.match(pointsRegex);
      if (ptMatch) {
        points = parseInt(ptMatch[1] || ptMatch[2], 10) || 1;
        prompt = prompt.replace(pointsRegex, "").trim();
      }

      currentQuestion = {
        id: `field_${Date.now()}_${Math.random().toString(36).substr(2, 7)}_${i}`,
        label: prompt,
        type: "text",
        options: [],
        correctAnswer: "",
        points,
        explanation: "",
        required: true,
      };
      continue;
    }

    // 6. Check if this is a Section Header / Category Break
    const isSectionHeader =
      line.length > 2 &&
      line.length < 80 &&
      !line.endsWith(".") &&
      !line.endsWith(",") &&
      !line.endsWith(";") &&
      !line.endsWith(":") &&
      i < contentLines.length - 1 &&
      !isQuestionSentence;

    if (isSectionHeader && currentQuestion) {
      finalizeQuestion(currentQuestion);
      currentQuestion = null;

      questions.push({
        id: `field_separator_${Date.now()}_${i}`,
        label: line,
        type: "separator",
        description: "",
        required: false,
      });
      continue;
    }

    // 7. Line continuation: append to active field
    if (currentQuestion) {
      if (currentQuestion.options.length === 0) {
        if (currentQuestion.correctAnswer) {
          currentQuestion.correctAnswer += " " + line;
        } else {
          currentQuestion.label += " " + line;
        }
      } else {
        // Append to the last option if it looks like wrapped text
        const lastOpt = currentQuestion.options[currentQuestion.options.length - 1];
        if (lastOpt) {
          lastOpt.text += " " + line;
        }
      }
    }
  }

  // Finalize last question
  if (currentQuestion) {
    finalizeQuestion(currentQuestion);
  }

  // Clean options: convert from [{ letter, text }] to string array ["text"]
  return questions.map((q) => {
    if (q.type === "separator") return q;

    let cleanOptions = [];
    if (Array.isArray(q.options) && q.options.length > 0) {
      cleanOptions = q.options.map((opt) => (typeof opt === "object" ? opt.text : String(opt)));
    }

    return {
      id: q.id,
      label: q.label,
      type: q.type || "text",
      options: cleanOptions,
      correctAnswer: q.correctAnswer || "",
      points: q.points || 1,
      explanation: q.explanation || "",
      required: !!q.required,
    };
  });
}

/**
 * Resolves a letter-based answer (e.g. "B") to the corresponding option string.
 */
function resolveAnswerLetterToOption(q) {
  if (!q.correctAnswer || !q.options || q.options.length === 0) return;

  const rawAns = q.correctAnswer.trim();
  // Check if rawAns is a single letter e.g. "A", "B", "C", "D"
  const singleLetterMatch = rawAns.match(/^[\(\[]?([A-Za-z0-9])[\)\]\.]?$/);
  if (singleLetterMatch) {
    const letter = singleLetterMatch[1].toUpperCase();
    const optObj = q.options.find((o) => typeof o === "object" && o.letter === letter);
    if (optObj) {
      q.correctAnswer = optObj.text;
      return;
    }
    // If options are index-based: A=0, B=1, C=2, D=3
    const charCode = letter.charCodeAt(0);
    if (charCode >= 65 && charCode <= 90) {
      const idx = charCode - 65;
      if (idx < q.options.length) {
        const target = q.options[idx];
        q.correctAnswer = typeof target === "object" ? target.text : target;
      }
    }
  }
}

/**
 * Detects if a document has an external "Answer Key:" or "Answers:" block at the end.
 */
function extractExternalAnswerKey(lines) {
  const answerMap = {};
  let answerKeyStartIndex = -1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^(?:answer\s*key|answers|solutions|correct\s*answers)[\:\s]*$/i.test(line)) {
      answerKeyStartIndex = i;
      break;
    }
  }

  if (answerKeyStartIndex === -1) {
    return { contentLines: lines, externalAnswerMap: {} };
  }

  const contentLines = lines.slice(0, answerKeyStartIndex);
  const keyLines = lines.slice(answerKeyStartIndex + 1);

  // Parse lines like "1. B", "2) London", "Q3: Paris"
  const keyItemRegex = /^(?:Q(?:uestion)?\s*(\d+)|\((\d+)\)|(\d+))[\.\:\)\-]?\s*(.+)$/i;
  keyLines.forEach((kLine) => {
    const m = kLine.match(keyItemRegex);
    if (m) {
      const qNum = parseInt(m[1] || m[2] || m[3], 10);
      const ans = m[4].trim();
      if (qNum) {
        answerMap[qNum] = ans;
      }
    }
  });

  return { contentLines, externalAnswerMap: answerMap };
}

/**
 * Universal file parser that handles PDF, DOCX, XLSX/CSV, and plain text files.
 * @param {File} file
 * @returns {Promise<{ questions: Array<object>, rawText: string, fileName: string }>}
 */
export async function parseDocumentFile(file) {
  const fileName = file.name || "Untitled Document";
  const extension = fileName.split(".").pop().toLowerCase();

  const arrayBuffer = await file.arrayBuffer();

  if (extension === "pdf") {
    const rawText = await extractTextFromPdf(arrayBuffer);
    const questions = parseQuestionsFromText(rawText);
    return { questions, rawText, fileName };
  }

  if (extension === "docx") {
    const rawText = await extractTextFromDocx(arrayBuffer);
    const questions = parseQuestionsFromText(rawText);
    return { questions, rawText, fileName };
  }

  if (extension === "xlsx" || extension === "xls" || extension === "csv") {
    const { questions, rawText } = await extractDataFromSpreadsheet(arrayBuffer);
    if (questions && questions.length > 0) {
      return { questions, rawText, fileName };
    }
    // If sheet wasn't strictly columnar, parse rawText with heuristic text parser
    const fallbackQuestions = parseQuestionsFromText(rawText);
    return { questions: fallbackQuestions, rawText, fileName };
  }

  // Fallback to text / markdown / rtf
  const textDecoder = new TextDecoder("utf-8");
  const rawText = textDecoder.decode(arrayBuffer);
  const questions = parseQuestionsFromText(rawText);
  return { questions, rawText, fileName };
}

/**
 * Master parser accepting either a File or raw text string
 * @param {{ file?: File, text?: string }}
 * @returns {Promise<{ questions: Array<object>, rawText: string, metadata: object }>}
 */
export async function parseDocumentToForm({ file, text } = {}) {
  if (file) {
    const res = await parseDocumentFile(file);
    return {
      questions: res.questions,
      rawText: res.rawText,
      metadata: { filename: res.fileName },
    };
  }
  if (text) {
    const questions = parseQuestionsFromText(text);
    return {
      questions,
      rawText: text,
      metadata: { filename: "Pasted Text" },
    };
  }
  return { questions: [], rawText: "", metadata: {} };
}

