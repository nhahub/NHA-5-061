// The public address of a stored donation photo. Safe to import in browser code (no file system).
export const photoUrl = (imageFile: string) => `/api/uploads/${imageFile}`;
