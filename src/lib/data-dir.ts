import "server-only";
import path from "node:path";

/** Raw data (pictures, OCR, JSON). Read-only for the app. See README.md for the layout. */
// The data folder is read at runtime only; it must never be traced into the build output
// (8 GB of pictures), hence the turbopackIgnore comment.
export const DATA_DIR = path.resolve(/*turbopackIgnore: true*/ process.env.DATA_DIR ?? "./data");
