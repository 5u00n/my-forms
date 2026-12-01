/**
 * Evaluates whether a respondent's answer matches the question's expected answer.
 * @param {object} field - Question definition containing correctAnswer, points, type, etc.
 * @param {object} responseData - Key-value map of submitted form answers
 * @returns {{ status: 'correct' | 'incorrect' | 'review' | 'none', isCorrect: boolean, pointsEarned: number, reason?: string }}
 */
export function evaluateAnswer(field, responseData) {
  if (!field) return { status: "none", isCorrect: false, pointsEarned: 0 };

  const hasAnswerKey =
    field.correctAnswer !== undefined &&
    field.correctAnswer !== null &&
    String(field.correctAnswer).trim() !== "";

  if (!hasAnswerKey) {
    return { status: "none", isCorrect: false, pointsEarned: 0 };
  }

  const rawValue = responseData?.[field.id];
  const value = rawValue;
  const maxPoints = Number(field.points) || 1;

  if (
    value === undefined ||
    value === null ||
    (Array.isArray(value) && value.length === 0) ||
    String(value).trim() === ""
  ) {
    return { status: "incorrect", isCorrect: false, pointsEarned: 0, reason: "Unanswered" };
  }

  if (field.type === "checkbox") {
    const expected = Array.isArray(field.correctAnswer)
      ? field.correctAnswer
      : String(field.correctAnswer || "")
          .split(/[,&]/)
          .map((s) => s.trim())
          .filter(Boolean);
    const actual = Array.isArray(value) ? value : [value].filter(Boolean);
    const setExpected = new Set(expected.map((s) => String(s).trim().toLowerCase()));
    const setActual = new Set(actual.map((s) => String(s).trim().toLowerCase()));
    const match = setExpected.size === setActual.size && [...setExpected].every((x) => setActual.has(x));
    return {
      status: match ? "correct" : "incorrect",
      isCorrect: match,
      pointsEarned: match ? maxPoints : 0,
    };
  }

  const cleanActual = String(value).trim().toLowerCase();
  const cleanExpected = String(field.correctAnswer).trim().toLowerCase();
  const match = cleanActual === cleanExpected;

  return {
    status: match ? "correct" : "incorrect",
    isCorrect: match,
    pointsEarned: match ? maxPoints : 0,
  };
}

export default evaluateAnswer;
