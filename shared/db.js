import mongoose from "mongoose";
import { HttpError } from "./http.js";

mongoose.set("bufferCommands", false);
mongoose.set("autoCreate", false);
mongoose.set("autoIndex", false);
export async function connectDatabase(uri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  // Initialize only after connection, including collections needed by transactions.
  for (const Model of Object.values(mongoose.models)) {
    await Model.createCollection();
    await Model.createIndexes();
  }
  return mongoose.connection;
}
export async function requireRecord(Model, id, label = "Record") {
  const record = await Model.findById(id);
  if (!record) throw new HttpError(404, `${label} not found`);
  return record;
}
export const model = (name, schema) =>
  mongoose.models[name] || mongoose.model(name, schema);
export const reference = (ref) => ({
  type: mongoose.Schema.Types.ObjectId,
  ref,
  required: true,
  index: true,
});
export const stringField = (maxlength = 10000) => ({
  type: String,
  required: true,
  trim: true,
  maxlength,
});
