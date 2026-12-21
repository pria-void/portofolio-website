import { createClient } from "next-sanity";
import { apiVersion, dataset, projectId } from "./env";

/** Klien baca-saja (dataset publik, lewat CDN). */
export const client = createClient({ projectId, dataset, apiVersion, useCdn: true });
