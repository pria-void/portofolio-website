"use client";

/** Konfigurasi Sanity Studio — panel admin di /studio */
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { visionTool } from "@sanity/vision";
import { apiVersion, dataset, projectId } from "./src/sanity/env";
import { schemaTypes } from "./src/sanity/schemaTypes";

export default defineConfig({
  name: "default",
  title: "Pria — Portofolio",
  basePath: "/studio",
  projectId,
  dataset,
  schema: { types: schemaTypes },
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title("Konten")
          .items([
            S.documentTypeListItem("project").title("Project"),
            S.documentTypeListItem("timelineItem").title("Perjalanan"),
          ]),
    }),
    visionTool({ defaultApiVersion: apiVersion }),
  ],
});
