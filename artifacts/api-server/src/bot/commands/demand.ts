import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { db, crewsTable, crewMembersTable, transactionsConfigTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { scwEmbed } from "../embed";
import { postToLogChannel } from "../logChannel";

export const data = new SlashCommandBuilder()
  .setName("demand")
  .setDescription("Demand to leave your current team")
  .addStringOption((opt) =>
    opt.setName("reason").setDescription("Reason for your demand (optional)").setRequired(false),
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  await interaction.deferReply();

  const guildId = interaction.guildId;

  if (guildId) {
    const [cfg] = await db
      .select()
      .from(transactionsConfigTable)
      .where(eq(transactionsConfigTable.guildId, guildId))
      .limit(1);
    if (cfg?.locked) {
      await interaction.editReply("🔒 Transactions are currently locked. Demands are disabled.");
      return;
    }
  }

  const reason = interaction.options.getString("reason") ?? "No reason provided";

  const [memberRecord] = await db
    .select({ crew: crewsTable })
    .from(crewMembersTable)
    .innerJoin(crewsTable, eq(crewMembersTable.crewId, crewsTable.id))
    .where(eq(crewMembersTable.discordId, interaction.user.id))
    .limit(1);

  if (!memberRecord) {
    await interaction.editReply("You are not currently on a crew.");
    return;
  }

  const crew = memberRecord.crew;

  const embed = scwEmbed()
    .setTitle("📋 Transfer Demand")
    .setColor(0xfaa61a)
    .setDescription(`<@${interaction.user.id}> has demanded their release from **${crew.name}**`)
    .addFields(
      { name: "Player", value: `<@${interaction.user.id}>` },
      { name: "Current Team", value: crew.name },
      { name: "Reason", value: reason },
    )
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
  if (guildId) {
    await postToLogChannel(interaction.client, guildId, "transactions", embed);
  }
}
