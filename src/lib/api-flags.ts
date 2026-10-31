// Which public forms go through the Express API (/api/v1) instead of the Next server actions.
// Turn one on only when the API is running and API_URL is set; set it back to false to roll back.
export const useApi = {
  contact: false,
  application: false,
  chapterRequest: false,
  donation: false,
  receipt: false,
  blood: false,
  // Admin sign-in/sign-out through the API. Sessions are shared, so switching back logs nobody out.
  auth: false,
};
