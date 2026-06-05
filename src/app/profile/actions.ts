"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { profileSchema, EXCHANGE_SCOPES } from "@/lib/validation";

export type ProfileState = { error?: string; success?: boolean };

export async function updateProfileAction(
  _prevState: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "You must be logged in to update your profile." };
  }

  const selectedPreferences = formData
    .getAll("preferences")
    .filter((value): value is (typeof EXCHANGE_SCOPES)[number] =>
      (EXCHANGE_SCOPES as readonly string[]).includes(value as string),
    );

  const parsed = profileSchema.safeParse({
    name: formData.get("name"),
    bio: formData.get("bio") ?? "",
    city: formData.get("city") ?? "",
    country: formData.get("country") ?? "",
    region: formData.get("region") ?? "",
    preferences: selectedPreferences,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  const { name, bio, city, country, region, preferences } = parsed.data;

  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      name,
      bio: bio || null,
      city: city || null,
      country: country || null,
      region: region || null,
      preferences,
    },
  });

  revalidatePath("/profile");
  return { success: true };
}
