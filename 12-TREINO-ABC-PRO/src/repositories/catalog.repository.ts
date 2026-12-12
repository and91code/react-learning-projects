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

  const firestorePresets = snapshot.docs
    .map((presetDoc) =>
      PresetSheetSchema.parse({ ...presetDoc.data(), id: presetDoc.id }),
    );
  const presetsById = new Map(
    firestorePresets.map((preset) => [preset.id, preset]),
  );
  for (const preset of approvedPresetSheets) {
    presetsById.set(preset.id, preset);
  }
  return [...presetsById.values()].sort((left, right) =>
    left.title.localeCompare(right.title),
  );
}

export async function listMuscleLists(
  db: Firestore,
): Promise<MuscleListCatalog[]> {
  assertOnline();
  const snapshot = await getDocsFromServer(collection(db, "muscle_lists"));

  const firestoreMuscleLists = snapshot.docs
    .map((listDoc) =>
      MuscleListCatalogSchema.parse({ ...listDoc.data(), id: listDoc.id }),
    );
  const muscleListsById = new Map(
    firestoreMuscleLists.map((list) => [list.id, list]),
  );
  for (const list of approvedMuscleLists) {
    muscleListsById.set(list.id, list);
  }
  return [...muscleListsById.values()].sort((left, right) =>
    left.title.localeCompare(right.title),
  );
}
