// src/utils/formatDate.js
export const formatDate = (dateString) => {
  if (!dateString) return "";

  const date = new Date(dateString);

  // Options for formatting
  const options = {
    year: "numeric",
    month: "short",  // Jan, Feb, etc.
    day: "2-digit",
  };

  return date.toLocaleDateString("en-US", options);
};
