import { Button } from "@/components/ui/button";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { useEffect, useState } from "react";
import logo from "../logo.png";

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const isAdmin = location.pathname.includes("/admin");
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setIsLoggedIn(!!user);
    });

    return () => unsubscribe();
  }, []);

  const handleLoginClick = async () => {
    if (isLoggedIn) {
      try {
        await signOut(auth);
        navigate("/admin");
      } catch (error) {
        console.error("Logout error:", error);
      }
    } else {
      navigate("/admin");
    }
  };

  return (
    <header className="w-full border-b bg-gradient-to-r from-[#315c24] to-brand-600 shadow-md">
      <div className="container h-16 sm:h-20 flex items-center justify-between px-3 sm:px-4">
        <div className="flex items-center">
          {location.pathname === "/store/login" ? (
            <img
              src={logo}
              alt="Logo"
              className="h-[4rem] sm:h-20 w-auto object-contain transition-transform duration-500"
              style={{ cursor: "default" }}
            />
          ) : (
            <Link to="/">
              <img
                src={logo}
                alt="Logo"
                className="h-[4rem] sm:h-20 w-auto object-contain transition-transform duration-500 cursor-pointer"
                onClick={() => navigate(isAdmin ? "/admin/dashboard" : "/")}
              />
            </Link>
          )}
          {isAdmin && (
            <span className="ml-2 text-white font-semibold text-lg">
              管理画面
            </span>
          )}
        </div>
        {isAdmin ? (
          <Button
            variant="outline"
            size="sm"
            className="text-xs sm:text-sm bg-white/10 text-white border-white/30 hover:bg-white/20 transition-all duration-300 ease-in-out"
            onClick={handleLoginClick}
          >
            {isLoggedIn ? "ログアウト" : "ログイン"}
          </Button>
        ) : null}
      </div>
    </header>
  );
};

export default Header;
