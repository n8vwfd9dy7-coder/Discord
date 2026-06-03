import { ChatInputCommandInteraction, GuildMember } from "discord.js";

const MOD_ROLES = [
  "Founder",
  "Co Owner",
  "Commissioner",
  "Community Admin",
  "Head Mod",
  "Senior Mod",
];

export function isMod(interaction: ChatInputCommandInteraction): boolean {
  const member = interaction.member as GuildMember | null;
  if (!member) return false;
  return member.roles.cache.some((r) => MOD_ROLES.includes(r.name));
}
