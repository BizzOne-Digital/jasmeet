import mongoose, { Schema, Model } from "mongoose";

interface IAppFlag {
  key: string;
  doneAt: Date;
}

const AppFlagSchema = new Schema<IAppFlag>({
  key: { type: String, required: true, unique: true },
  doneAt: { type: Date, default: Date.now },
});

const AppFlag: Model<IAppFlag> =
  mongoose.models.AppFlag || mongoose.model<IAppFlag>("AppFlag", AppFlagSchema);

export default AppFlag;
