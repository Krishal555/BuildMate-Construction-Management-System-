import React, { useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";

export default function SafeNavigate({ to, replace = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const attemptedRef = useRef(false);

  useEffect(() => {
    if (attemptedRef.current) return;
    attemptedRef.current = true;
    try {
      const current = `${location.pathname}${location.search || ""}`;
      const target = String(to || "");
      if (target && current !== target) {
        navigate(target, { replace });
      }
    } catch (e) {
      console.error("SafeNavigate failed:", e);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
