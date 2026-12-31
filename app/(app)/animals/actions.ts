"use server";

import { redirect } from "next/navigation";
import { actionError, actionNotice, actionOk, revalidateApp } from "@/app/components/action-result";
import {
  parseAnimalStatus,
  parseGenotype,
  parseSex,
  parseTraits,
  parseTraitLevels,
  nowIso,
  textField,
} from "@/lib/db/form";
import { nextPhotoUrl, parsePhotoForm } from "@/lib/db/animal-photo";
import {
  discardPreviousAnimalPhoto,
  removeManagedAnimalPhoto,
  uploadAnimalPhoto,
} from "@/lib/db/animal-photo-storage";
import { archiveAnimalCoverPhoto, setOwnedGalleryCover } from "@/lib/db/gallery-cover";
import { parentSexAssignmentError } from "@/lib/db/parent-sex";
import { replaceGenes } from "@/lib/db/genes";
import { getAnimal, getSettings } from "@/lib/db/queries";
import {
  animalIsReferenced,
  deleteOwnedAnimal,
  deleteOwnedFeeding,
  deleteOwnedWeight,
  getOwnedAnimal,
  getOwnedAnimalsByIds,
  insertOwnedAnimal,
  insertFeedingForAllOwned,
  deleteFeedingsOnDate,
  insertOwnedFeeding,
  insertOwnedWeight,
  issueNextAnimalCode,
  patchOwnedAnimalCadence,
  patchOwnedAnimalCrestLinkId,
  replaceOwnedAnimalGenes,
  updateOwnedAnimal,
} from "@/lib/db/animal-io";
import {
  deleteProjectMembersForAnimal,
  issueOwnedCrestLink,
  retireOwnedCrestLink,
  syncOwnedCrestLinkParents,
} from "@/lib/db/crest-link-io";
import { newId, newSlug } from "@/lib/db/store";
import { requireAppUser } from "@/lib/auth/session";
import { parseCheckEveryDays } from "@/lib/care/check-cadence";
import type { AnimalRecord } from "@/lib/db/types";

function parseAnimalFields(formData: FormData, existing?: AnimalRecord) {
  const name = textField(formData, "name");
  if (!name) {
    return { error: "名前は必須です。" as const };
  }
  const isPublic = formData.get("isPublic") === "on";
  const traits = parseTraits(formData);
  const cadence = parseCheckEveryDays(formData, existing?.checkEveryDays);
  if (cadence.error !== null) {
    return { error: cadence.error };
  }
  return {
    error: null,
    data: {
      name,
      sex: parseSex(textField(formData, "sex")),
      hatchDate: textField(formData, "hatchDate"),
      status: parseAnimalStatus(textField(formData, "status")),
      sireId: textField(formData, "sireId"),
      damId: textField(formData, "damId"),
      morphLabel: textField(formData, "morphLabel"),
      traits,
      traitLevels: parseTraitLevels(formData, traits),
      notes: textField(formData, "notes"),
      prefecture: textField(formData, "prefecture"),
      isPublic,
      shareSlug: existing?.shareSlug || (isPublic ? newSlug() : ""),
      genotype: parseGenotype(formData),
      checkEveryDays: cadence.days,
    },
  };
}

function applyCheckEveryDays(
  record: AnimalRecord,
  days: number | undefined,
) {
  if (days == null) {
    delete record.checkEveryDays;
    return;
  }
  record.checkEveryDays = days;
}

async function photoUrlFromForm(animalId: string, formData: FormData, existing = "") {
  const intent = parsePhotoForm(formData);
  if (intent.error) {
    return { error: intent.error, photoUrl: existing, uploaded: null as string | null };
  }
  const uploaded = intent.file ? await uploadAnimalPhoto(animalId, intent.file) : null;
  return {
    error: null as string | null,
    photoUrl: nextPhotoUrl(
      existing,
      uploaded,
      intent.remove,
      textField(formData, "photoUrl"),
    ),
    uploaded,
  };
}

export async function createAnimal(formData: FormData) {
  const parsed = parseAnimalFields(formData);
  if (parsed.error || !parsed.data) {
    return actionError(parsed.error ?? "登録できませんでした。");
  }
  const fields = parsed.data;
  const user = await requireAppUser();

  const id = newId();
  const stamp = nowIso();
  let uploaded: string | null = null;

  try {
    const photo = await photoUrlFromForm(id, formData);
    if (photo.error) return actionError(photo.error);
    uploaded = photo.uploaded;

    const parents = await getOwnedAnimalsByIds(user.id, [
      fields.sireId,
      fields.damId,
    ]);
    const parentError = parentSexAssignmentError(
      parents,
      fields.sireId,
      fields.damId,
    );
    if (parentError) throw new Error(parentError);

    const settings = await getSettings();
    const genes = replaceGenes([], id, fields.genotype);
    const record: AnimalRecord = {
      id,
      crestLinkId: "",
      code: await issueNextAnimalCode(user.id),
      name: fields.name,
      sex: fields.sex,
      hatchDate: fields.hatchDate,
      status: fields.status,
      sireId: fields.sireId,
      damId: fields.damId,
      morphLabel: fields.morphLabel,
      traits: fields.traits,
      traitLevels: fields.traitLevels,
      notes: fields.notes,
      photoUrl: photo.photoUrl,
      prefecture: fields.prefecture || settings.prefecture,
      checkEveryDays: fields.checkEveryDays,
      isPublic: fields.isPublic,
      shareSlug: fields.isPublic
        ? fields.shareSlug || newSlug()
        : fields.shareSlug,
      createdAt: stamp,
      updatedAt: stamp,
    };
    await insertOwnedAnimal(user.id, record, genes);
    try {
      const link = await issueOwnedCrestLink(user.id, record);
      await patchOwnedAnimalCrestLinkId(user.id, id, link.id);
    } catch (error) {
      await deleteOwnedAnimal(user.id, id).catch(() => undefined);
      throw error;
    }
  } catch (error) {
    if (uploaded) {
      await removeManagedAnimalPhoto(uploaded).catch(() => undefined);
    }
    return actionError(error, "登録できませんでした。");
  }

  revalidateApp("/animals", `/animals/${id}`);
  return actionOk(`/animals/${id}`);
}

export async function updateAnimal(id: string, formData: FormData) {
  const existing = await getAnimal(id);
  if (!existing) {
    return actionError("個体が見つかりません。");
  }

  const parsed = parseAnimalFields(formData, existing);
  if (parsed.error || !parsed.data) {
    return actionError(parsed.error ?? "保存できませんでした。");
  }
  const fields = parsed.data;

  if (fields.sireId === id || fields.damId === id) {
    return actionError("自分自身を親にはできません。");
  }

  const previousPhotoUrl = existing.photoUrl;
  let uploaded: string | null = null;

  try {
    const photo = await photoUrlFromForm(id, formData, previousPhotoUrl);
    if (photo.error) return actionError(photo.error);
    uploaded = photo.uploaded;
    const user = await requireAppUser();
    const parents = await getOwnedAnimalsByIds(user.id, [
      fields.sireId,
      fields.damId,
    ]);
    const parentError = parentSexAssignmentError(
      parents,
      fields.sireId,
      fields.damId,
      { sireId: existing.sireId, damId: existing.damId },
    );
    if (parentError) throw new Error(parentError);

    const next: AnimalRecord = {
      ...existing,
      name: fields.name,
      sex: fields.sex,
      hatchDate: fields.hatchDate,
      status: fields.status,
      sireId: fields.sireId,
      damId: fields.damId,
      morphLabel: fields.morphLabel,
      traits: fields.traits,
      traitLevels: fields.traitLevels,
      notes: fields.notes,
      photoUrl: photo.photoUrl,
      prefecture: fields.prefecture,
      isPublic: fields.isPublic,
      shareSlug:
        fields.isPublic && !existing.shareSlug
          ? newSlug()
          : existing.shareSlug,
      updatedAt: nowIso(),
    };
    applyCheckEveryDays(next, fields.checkEveryDays);
    const genes = await replaceOwnedAnimalGenes(id, fields.genotype);
    await updateOwnedAnimal(user.id, next, genes);
    await syncOwnedCrestLinkParents(next);
    if (previousPhotoUrl && previousPhotoUrl !== photo.photoUrl) {
      await archiveAnimalCoverPhoto(id, previousPhotoUrl).catch(() => undefined);
    }
  } catch (error) {
    if (uploaded) {
      await removeManagedAnimalPhoto(uploaded).catch(() => undefined);
    }
    return actionError(error, "保存できませんでした。");
  }

  revalidateApp("/animals", `/animals/${id}`);
  return actionOk(`/animals/${id}`);
}

export async function deleteAnimal(
  id: string,
): Promise<{ error: string | null; deleted: boolean }> {
  if (!id) return { error: "削除できませんでした。", deleted: false };
  let previousPhotoUrl = "";
  try {
    const user = await requireAppUser();
    if (await animalIsReferenced(user.id, id)) {
      throw new Error(
        "血統または繁殖ペアで参照されているため削除できません。先に紐付けを外してください。",
      );
    }
    const existingRow = await getOwnedAnimal(user.id, id);
    previousPhotoUrl = existingRow?.photoUrl ?? "";
    if (existingRow) {
      await retireOwnedCrestLink(user.id, existingRow);
    }
    await deleteProjectMembersForAnimal(id);
    await deleteOwnedAnimal(user.id, id);
  } catch (error) {
    return { error: actionError(error, "削除できませんでした。").error, deleted: false };
  }
  await discardPreviousAnimalPhoto(previousPhotoUrl, "", id).catch(() => undefined);

  revalidateApp("/animals");
  return { error: null, deleted: true };
}

export async function deleteAnimalForm(
  _prev: { error: string | null; deleted: boolean },
  formData: FormData,
): Promise<{ error: string | null; deleted: boolean }> {
  return deleteAnimal(textField(formData, "animalId"));
}

export async function addWeight(animalId: string, formData: FormData) {
  const weightG = Number(textField(formData, "weightG"));
  if (!Number.isFinite(weightG) || weightG <= 0) {
    return actionError("体重は正の数で入力してください。");
  }
  const weighedOn =
    textField(formData, "weighedOn") || new Date().toISOString().slice(0, 10);

  try {
    const user = await requireAppUser();
    await insertOwnedWeight(user.id, {
      id: newId(),
      animalId,
      weighedOn,
      weightG,
      notes: textField(formData, "notes"),
    });
  } catch (error) {
    return actionError(error, "記録できませんでした。");
  }

  revalidateApp("/", `/animals/${animalId}`);
  return actionNotice("記録しました");
}

export async function addFeeding(animalId: string, formData: FormData) {
  const fedOn = textField(formData, "fedOn") || new Date().toISOString().slice(0, 10);
  try {
    const user = await requireAppUser();
    await insertOwnedFeeding(user.id, {
      id: newId(),
      animalId,
      fedOn,
      food: textField(formData, "food"),
      notes: textField(formData, "notes"),
    });
  } catch (error) {
    return actionError(error, "記録できませんでした。");
  }
  revalidateApp("/", "/animals", `/animals/${animalId}`);
  return actionNotice("記録しました");
}

export async function deleteFeeding(animalId: string, feedingId: string) {
  try {
    const user = await requireAppUser();
    await deleteOwnedFeeding(user.id, animalId, feedingId);
  } catch (error) {
    return actionError(error, "削除できませんでした。");
  }
  revalidateApp("/animals", `/animals/${animalId}`);
  return actionNotice("削除しました");
}

export async function updateCheckCadence(id: string, formData: FormData) {
  const existing = await getAnimal(id);
  if (!existing) {
    return actionError("個体が見つかりません。");
  }
  const cadence = parseCheckEveryDays(formData, existing.checkEveryDays);
  if (cadence.error !== null) {
    return actionError(cadence.error);
  }

  try {
    const user = await requireAppUser();
    await patchOwnedAnimalCadence(user.id, id, cadence.days);
  } catch (error) {
    return actionError(error, "保存できませんでした。");
  }

  revalidateApp("/", `/animals/${id}`);
  redirect(`/animals/${id}#check-cadence`);
}

export async function deleteWeight(animalId: string, weightId: string) {
  try {
    const user = await requireAppUser();
    await deleteOwnedWeight(user.id, animalId, weightId);
  } catch (error) {
    return actionError(error, "削除できませんでした。");
  }
  revalidateApp(`/animals/${animalId}`);
  return actionNotice("削除しました");
}

export async function setGalleryCover(formData: FormData) {
  const animalId = textField(formData, "animalId");
  try {
    const user = await requireAppUser();
    await setOwnedGalleryCover(user.id, animalId, textField(formData, "photoId"));
  } catch (error) {
    return actionError(error, "表紙写真を変更できませんでした。");
  }
  revalidateApp("/gallery", "/animals", `/animals/${animalId}`);
  return actionOk();
}

function feedingDateField(formData: FormData): string | null {
  const today = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
  const fedOn = textField(formData, "fedOn") || today;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fedOn) || fedOn > today) return null;
  return fedOn;
}

export async function addFeedingForAll(formData: FormData) {
  const fedOn = feedingDateField(formData);
  if (!fedOn) return actionNotice("日付を確認してください");
  try {
    const user = await requireAppUser();
    let count = 0;
    for (const [key, value] of formData.entries()) {
      if (!key.startsWith("food_")) continue;
      const food = String(value).trim();
      if (!food) continue;
      count += await insertFeedingForAllOwned(user.id, food, fedOn, [key.slice(5)]);
    }
    revalidateApp("/", "/animals");
    return actionNotice(count ? `${count}匹に記録しました` : "選ばれていません");
  } catch (error) {
    return actionError(error, "記録できませんでした。");
  }
}

export async function addWeightsForAll(formData: FormData) {
  const weighedOn = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
  try {
    const user = await requireAppUser();
    let count = 0;
    for (const [key, value] of formData.entries()) {
      if (!key.startsWith("weight_")) continue;
      const weightG = Number(String(value).trim());
      if (!Number.isFinite(weightG) || weightG <= 0) continue;
      await insertOwnedWeight(user.id, {
        id: newId(),
        animalId: key.slice("weight_".length),
        weighedOn,
        weightG,
        notes: "",
      });
      count += 1;
    }
    revalidateApp("/", "/animals");
    return actionNotice(count ? `${count}匹に記録しました` : "体重を入れてください");
  } catch (error) {
    return actionError(error, "記録できませんでした。");
  }
}

export async function deleteTodayFeedings(formData: FormData) {
  const fedOn = feedingDateField(formData);
  if (!fedOn) return actionNotice("日付を確認してください");
  try {
    const user = await requireAppUser();
    const count = await deleteFeedingsOnDate(user.id, fedOn);
    revalidateApp("/", "/animals");
    return actionNotice(`${count}件を削除しました`);
  } catch (error) {
    return actionError(error, "削除できませんでした。");
  }
}
