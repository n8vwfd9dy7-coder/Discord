import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from "discord.js";

export const data = new SlashCommandBuilder()
  .setName("help")
  .setDescription("Show all available commands");

export async function execute(interaction: ChatInputCommandInteraction) {
  const embed = new EmbedBuilder()
    .setTitle("👀 SCW Preseason — Commands")
    .setColor(0x5865f2)
    .addFields(
      {
        name: "👀 Everyone",
        value: [
          "`/help` — Show all commands",
          "`/crews` — All crews and rosters",
          "`/roster [crew]` — Single crew's roster",
          "`/demand [player] [crew]` — Submit a transfer demand",
        ].join("\n"),
      },
      {
        name: "⭐ Crew Owner",
        value: ["`/promote @user [crew]` — Promote a user to captain"].join("\n"),
      },
      {
        name: "⭐ Crew Owner / Captain",
        value: [
          "`/sign-player [player] @user` — Sign a player to your crew",
          "`/release-player [player]` — Release a player from your crew",
          "`/match-results [t1] [s1] [t2] [s2]` — Post a match result",
        ].join("\n"),
      },
      {
        name: "🛡️ Founder / Co Owner / Commissioner / Community Admin / Head Mod / Senior Mod",
        value: [
          "`/league` — League standings",
          "`/addteam [name] [owner] [captain] [strikes]` — Create a new crew",
          "`/disband-crew [name]` — Permanently delete a crew",
          "`/set-crew-size [crew] [size]` — Set max roster size",
          "`/add-role @user [role]` — Assign a Discord role",
          "`/strike [crew] [reason]` — Strike a crew",
          "`/unstrike [crew]` — Remove a crew's last strike",
          "`/suspend [player] @user [reason]` — Suspend a player",
          "`/bail [player] @user` — Lift a suspension",
        ].join("\n"),
      },
      {
        name: "👑 Server Owner",
        value: ["`/setup` — Manual setup guide"].join("\n"),
      },
    )
    .setTimestamp();

  await interaction.reply({ embeds: [embed], ephemeral: true });
}
