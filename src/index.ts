import "dotenv/config";
import { setTimeout as delay } from "node:timers/promises";
import { Supadata } from "@supadata/js";
import { summarizeTranscript } from "./summarize.js";

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }

  return value;
}

async function getTranscript(supadata: Supadata, reelUrl: string) {
  const response = await supadata.transcript({
    url: reelUrl,
    mode: "auto",
    text: false,
  });

  if (!("jobId" in response)) {
    return response.content;
  }

  console.log("Waiting for Supadata to generate the transcript...");

  for (let attempt = 0; attempt < 20; attempt += 1) {
    await delay(3000);
    const job = await supadata.transcript.getJobStatus(response.jobId);

    if (job.status === "completed") {
      return job.result?.content;
    }

    if (job.status === "failed") {
      throw new Error(`Transcription failed: ${JSON.stringify(job.error)}`);
    }
  }

  throw new Error("Timed out waiting for the transcript.");
}

async function main() {
  const reelUrl = process.argv[2];
  if (!reelUrl) {
    throw new Error('Usage: npm run dev -- "<instagram-reel-url>"');
  }

  const summaryOptions = {
    apiKey: requireEnv("GROQ_API_KEY"),
    model: requireEnv("GROQ_MODEL"),
    language: requireEnv("SUMMARY_LANGUAGE"),
  };

  const supadata = new Supadata({
    apiKey: requireEnv("SUPADATA_API_KEY"),
  });

  const content = await getTranscript(supadata, reelUrl);
  const transcript = (
    typeof content === "string"
      ? content
      : content!.map((segment) => segment.text).join(" ")
  ).trim();

  if (!transcript) {
    throw new Error("Supadata returned an empty transcript.");
  }

  const summary = await summarizeTranscript(transcript, summaryOptions);
  console.log(summary);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});