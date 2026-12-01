import React, { useState } from "react";
import { Outlet, NavLink, useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  FileText,
  Layers,
  Users,
  Plus,
  LogOut,
  Sun,
  Moon,
  ChevronDown,
  LogIn,
} from "lucide-react";
import { useAuthStore } from "@/stores/authStore";
import { toast } from "@/lib/toast";

export default function AppLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [theme, setTheme] = useState(() => {
    return document.documentElement.classList.contains("dark") ? "dark" : "light";
  });

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    if (nextTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      toast.success("Signed out successfully");
      navigate("/login");
    } catch (err) {
      toast.error("Failed to sign out: " + err.message);
    }
  };

  const navLinks = [
    { to: "/forms", label: "All Forms", icon: FileText, active: location.pathname === "/forms" || location.pathname === "/" },
    { to: "/forms/combiner", label: "Form Combiner", icon: Layers, active: location.pathname === "/forms/combiner" },
    { to: "/forms/shared", label: "Shared Forms", icon: Users, active: location.pathname === "/forms/shared" },
  ];

  const isBuilderRoute = location.pathname.startsWith("/forms/builder");

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Top Navigation Bar (hidden on full-screen Form Builder) */}
      {!isBuilderRoute && (
        <header className="sticky top-0 z-30 w-full border-b border-border/80 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          {/* Left: Brand & Navigation */}
          <div className="flex items-center gap-6">
            <NavLink to="/forms" className="flex items-center gap-2.5 transition-opacity hover:opacity-90">
              <div className="h-8 w-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold shadow-xs">
                <FileText className="h-4 w-4" />
              </div>
              <span className="font-semibold text-sm tracking-tight text-foreground flex items-center gap-1.5">
                Forms Engine
                <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full font-medium">Pro</span>
              </span>
            </NavLink>

            {/* Desktop Navigation Links */}
            <nav className="hidden sm:flex items-center gap-1">
              {navLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                      item.active
                        ? "bg-muted text-foreground"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>

          {/* Right: Actions, Theme, and Login / User Avatar */}
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => navigate("/forms/builder/new")}
              className="h-8 text-xs gap-1.5 shadow-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New Form</span>
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
              title="Toggle Theme"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>

            {/* Login / Profile Dropdown on Top Right */}
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="h-8 w-8 rounded-full p-0 ring-1 ring-border hover:ring-primary/40">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={user?.photoURL} alt={user?.displayName || "User"} />
                      <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                        {(user?.displayName || user?.email || "U").charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 mt-1">
                  <DropdownMenuLabel className="font-normal text-xs text-muted-foreground">
                    Signed in as
                    <p className="font-medium text-foreground truncate mt-0.5">{user?.email}</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate("/forms")} className="cursor-pointer">
                    <FileText className="h-4 w-4 mr-2" />
                    <span>All Forms</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={toggleTheme} className="cursor-pointer">
                    {theme === "dark" ? <Sun className="h-4 w-4 mr-2" /> : <Moon className="h-4 w-4 mr-2" />}
                    <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive cursor-pointer">
                    <LogOut className="h-4 w-4 mr-2" />
                    <span>Sign Out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/login")}
                className="h-8 text-xs gap-1.5 border-primary/30 text-primary"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </Button>
            )}
          </div>
        </div>

        {/* Mobile Navigation Links */}
        <div className="sm:hidden flex items-center justify-around border-t border-border/50 py-1.5 px-4 bg-muted/20">
          {navLinks.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium ${
                  item.active ? "text-primary font-semibold" : "text-muted-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </header>
      )}

      {/* Main Content */}
      <main className={isBuilderRoute ? "flex-1 w-full" : "flex-1 p-4 sm:p-6 md:p-8 overflow-auto max-w-7xl w-full mx-auto"}>
        <Outlet />
      </main>
    </div>
  );
}
