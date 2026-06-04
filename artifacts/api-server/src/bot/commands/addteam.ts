import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { db, crewsTable, crewMembersTable } from "@workspace/db";
import { isMod } from "../permissions";

export const data = new SlashCommandBuilder()
  .setName("addteam")
  .setDescription("Create a new crew (Mod+ only)")
  .addStringOption((opt) => opt.setName("name").setDescription("Crew name").setRequired(true))
  .addStringOption((opt) => opt.setName("owner").setDescription("Owner Discord ID or mention").setRequired(true))
  .addStringOption((opt) => opt.setName("captain").setDescription("Captain Discord ID or mention (use 'none' to skip)").setRequired(true))
  .addIntegerOption((opt) => opt.setName("strikes").setDescription("Initial strike count (default 0)").setRequired(false).setMinValue(0).setMaxValue(10));

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!isMod(interaction)) {
    await interaction.reply({ content: "You need the Founder, Senior Mod, or Mod role.", ephemeral: true });
    return;
  }

  await interaction.deferReply({ ephemeral: true });

  const name = interaction.options.getString("name", true).trim();
  const ownerRaw = interaction.options.getString("owner", true).trim();
  const captainRaw = interaction.options.getString("captain", true).trim();
  const strikes = interaction.options.getInteger("strikes") ?? 0;

  const ownerId = ownerRaw.replace(/[<@!>]/g, "");
  const captainId = captainRaw.toLowerCase() === "none" ? null : captainRaw.replace(/[<@!>]/g, "");

  try {
    const [crew] = await db.insert(crewsTable).values({
      name,
      ownerDiscordId: ownerId,
      captainDiscordId: captainId,
      strikes,
      maxSize: 10,
    }).returning();

    if (!crew) throw new Error("Insert failed");

    await db.insert(crewMembersTable).values({
      crewId: crew.id,
      discordId: ownerId,
      displayName: `<@${ownerId}>`,
      role: "owner",
    });

    if (captainId && captainId !== ownerId) {
      await db.insert(crewMembersTable).values({
        crewId: crew.id,
        discordId: captainId,
        displayName: `<@${captainId}>`,
        role: "captain",
      });
    }

    await interaction.editReply(
      `✅ Crew **${name}** created!\nOwner: <@${ownerId}>${captainId ? `\nCaptain: <@${captainId}>` : ""}\nStrikes: ${strikes}`,
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("unique") || msg.includes("duplicate")) {
      await interaction.editReply(`A crew named **${name}** already exists.`);
    } else {
      await interaction.editReply(`Failed to create crew: ${msg}`);
    }
  }
}
