import { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import { scwEmbed } from "../embed";

export const data = new SlashCommandBuilder()
  .setName("help")
  .setDescription("View all available commands");

export async function execute(interaction: ChatInputCommandInteraction) {
  const embed = scwEmbed()
    .setTitle("SCW Preseason — Commands")
    .setColor(0x5865f2)
    .addFields(
      {
        name: "🌐 Everyone",
        value: [
          "`/help` — View all commands",
          "`/roster` — View a team's roster",
          "`/demand` — Demand to leave your current team",
        ].join("\n"),
      },
      {
        name: "👑 Owner Only",
        value: [
          "`/appoint` — Appoint a new owner to your team",
          "`/crew rename` — Rename your crew",
        ].join("\n"),
      },
      {
        name: "🏅 Owner / Captain",
        value: [
          "`/sign` — Sign a player to your team",
          "`/release` — Release a player from your team",
          "`/promote` — Give a player a Captain role",
          "`/demote` — Remove a Captain role",
          "`/score` — Report a match result",
        ].join("\n"),
      },
      {
        name: "🔨 Mod+",
        value: [
          "`/addteam` — Create a new team",
          "`/disband` — Disband a team",
          "`/strike` — Give a team a strike (3 = disband)",
          "`/clearstrike` — Clear all strikes from a team",
          "`/suspend` — Suspend a player",
          "`/bail` — Remove a player's suspension early",
          "`/warn` — Warn a member (DM sent)",
          "`/warns` — View warnings for a member",
          "`/clearwarn` — Remove all warnings from a member",
          "`/modstrike` — Give a mod a strike (3 = alert)",
          "`/mute` — Timeout a member",
          "`/kick` — Kick a member from the server",
          "`/ban` — Ban a member from the server",
          "`/roleall` — Assign a role to every member",
          "`/transactions lock` — Lock signings & releases",
          "`/transactions unlock` — Unlock signings & releases",
          "`/setup` — Configure bot channels and roles",
        ].join("\n"),
      },
    )
    .setTimestamp();

  await interaction.reply({ embeds: [embed], ephemeral: true });
}
