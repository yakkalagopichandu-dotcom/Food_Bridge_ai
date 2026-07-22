import { NavLink } from "react-router-dom";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/clerk-react";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `text-sm font-medium transition-colors duration-150 ${
    isActive ? "text-primary" : "text-text-secondary hover:text-text-primary"
  }`;

export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-background/80 backdrop-blur">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <NavLink to="/" className="flex items-center gap-2 text-lg font-bold">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-background">
            🥗
          </span>
          FoodBridge <span className="text-primary">AI</span>
        </NavLink>

        <div className="hidden items-center gap-8 md:flex">
          <NavLink to="/browse" className={navLinkClass}>
            Find Donations
          </NavLink>
          <NavLink to="/donate" className={navLinkClass}>
            Donate Food
          </NavLink>
          <NavLink to="/dashboard" className={navLinkClass}>
            Dashboard
          </NavLink>
        </div>

        <div className="flex items-center gap-3">
          <SignedOut>
            <SignInButton mode="modal">
              <button className="btn-secondary py-2 px-4 text-sm">Sign in</button>
            </SignInButton>
          </SignedOut>
          <SignedIn>
            <UserButton afterSignOutUrl="/" />
          </SignedIn>
          <NavLink to="/donate" className="btn-primary py-2 px-4 text-sm">
            Donate Food
          </NavLink>
        </div>
      </nav>
    </header>
  );
}
