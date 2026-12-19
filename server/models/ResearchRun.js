import mongoose from "mongoose";

const StepSchema = new mongoose.Schema({
  stage: String,
  message: String,
  input: mongoose.Schema.Types.Mixed,
  output: mongoose.Schema.Types.Mixed,
  startedAt: Date,
  finishedAt: Date
}, { _id: false });

const SourceSchema = new mongoose.Schema({
  title: String, url: String, content: String, score: Number,
  domain: String
}, { _id: false });

const ResearchRunSchema = new mongoose.Schema({
  query: { type: String, required: true },
  architecture: { type: String, required: true },
  status: { type: String, enum: ["queued","planning","searching","synthesizing","completed","failed"], default: "queued" },
  progress: { type: Number, default: 0 },
  plan: [String],
  steps: [StepSchema],
  sources: [SourceSchema],
  report: { type: String, default: "" },
  evaluation: { type: mongoose.Schema.Types.Mixed, default: null },
  error: { type: String, default: "" },
  startedAt: Date,
  completedAt: Date
}, { timestamps: true });

export default mongoose.model("ResearchRun", ResearchRunSchema);
