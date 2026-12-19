import { z } from "zod";

export type BaseMusic = z.infer<typeof BaseMusicSchema>;
export type Music = z.infer<typeof MusicSchema>;
export type MusicWithCollections = z.infer<typeof MusicWithCollectionsSchema>;
export type MusicDetails = z.infer<typeof MusicDetailsSchema>;
