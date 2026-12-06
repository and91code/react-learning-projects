import {
  collection,
  getDocsFromServer,
  type Firestore,
} from "firebase/firestore";
import {
  MuscleListCatalogSchema,
  PresetSheetSchema,
  type MuscleListCatalog,
  type PresetSheet,
} from "../schemas/fitness.schemas";
import {
  approvedMuscleLists,
  approvedPresetSheets,
} from "../data/approved-workout-catalog";
import { assertOnline } from "../services/network.service";

export async function listPresetSheets(
  db: Firestore,
): Promise<PresetSheet[]> {
  assertOnline();
  const snapshot = await getDocsFromServer(
    collection(db, "preset_sheets"),
  );

  const presets = snapshot.docs
    .map((presetDoc) =>
      PresetSheetSchema.parse({ ...presetDoc.data(), id: presetDoc.id }),
    )
    .sort((left, right) => left.title.localeCompare(right.title));
  return presets.length > 0 ? presets : approvedPresetSheets;
}

export async function listMuscleLists(
  db: Firestore,
): Promise<MuscleListCatalog[]> {
  assertOnline();
  const snapshot = await getDocsFromServer(collection(db, "muscle_lists"));

  const muscleLists = snapshot.docs
    .map((listDoc) =>
      MuscleListCatalogSchema.parse({ ...listDoc.data(), id: listDoc.id }),
    )
    .sort((left, right) => left.title.localeCompare(right.title));
  return muscleLists.length > 0 ? muscleLists : approvedMuscleLists;
}
