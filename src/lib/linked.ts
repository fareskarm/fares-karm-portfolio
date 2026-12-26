// The site's link to its Firebase project: the project's public settings, read from
// .env.local when the site is built, and the address of a document in its database.
//
// None of these is a secret (they are sent to every visitor's browser by any Firebase
// site); what protects the data is the rules file, firestore.rules. A visitor's page talks
// to the database through plain requests from here, so it never loads Firebase's own code:
// only the dashboard does (control/data/firebase.ts).

const env = import.meta.env;
const value = (name: string) => ((env[name] as string | undefined) ?? "").trim();

export const firebaseConfig = {
  apiKey: value("VITE_FIREBASE_API_KEY"),
  authDomain: value("VITE_FIREBASE_AUTH_DOMAIN"),
  projectId: value("VITE_FIREBASE_PROJECT_ID"),
  storageBucket: value("VITE_FIREBASE_STORAGE_BUCKET"),
  messagingSenderId: value("VITE_FIREBASE_MESSAGING_SENDER_ID"),
  appId: value("VITE_FIREBASE_APP_ID"),
};

/**
 * The free file host that takes the dashboard's uploads (Cloudinary), for as long as the
 * project's own storage is not switched on: that needs a card on the Firebase account.
 * Both values are public. The preset allows one thing, adding a file; it cannot read,
 * replace or delete. Deleting a file takes the host's API key, which is not here: the
 * owner saves it from Settings, into the database (control/data/firebase.ts).
 */
export const uploadHost = {
  cloud: value("VITE_CLOUDINARY_CLOUD"),
  preset: value("VITE_CLOUDINARY_PRESET"),
};
export const hasUploadHost = Boolean(uploadHost.cloud && uploadHost.preset);
/** The largest picture, font or document an upload takes, in MB. The host's free plan stops at 10. */
export const UPLOAD_MB = hasUploadHost ? 10 : 25;

/** Whether the site was built with a Firebase project to talk to. */
export const linked = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

/** The address of one document, for a request made without Firebase's code. */
export const docUrl = (path: string) =>
  `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/${path}?key=${firebaseConfig.apiKey}`;

/** Where this browser keeps the last published content it saw, so the next visit opens on it at once. */
export const PUBLISHED_KEY = "fk:published";
