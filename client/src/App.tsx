import { useEffect } from "react";
import { Routes, Route } from "react-router-dom";
import { useAuth, useUser } from "@clerk/clerk-react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Landing from "./pages/Landing";
import Donate from "./pages/Donate";
import Browse from "./pages/Browse";
import DonationDetail from "./pages/DonationDetail";
import Dashboard from "./pages/Dashboard";
import { authedApi } from "./lib/api";

export default function App() {
  const { getToken, isSignedIn } = useAuth();
  const { user } = useUser();

  useEffect(() => {
    if (!isSignedIn || !user) return;

    (async () => {
      try {
        const client = await authedApi(getToken);
        await client.post("/users/sync", {
          email: user.primaryEmailAddress?.emailAddress ?? "",
          name: user.fullName ?? user.username ?? "User",
        });
      } catch (err) {
        // Ignore sync failures for now; authentication still works client-side.
      }
    })();
  }, [getToken, isSignedIn, user]);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/donate" element={<Donate />} />
          <Route path="/browse" element={<Browse />} />
          <Route path="/donations/:id" element={<DonationDetail />} />
          <Route path="/dashboard" element={<Dashboard />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
