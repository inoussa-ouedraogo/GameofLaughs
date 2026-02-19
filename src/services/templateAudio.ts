import { Audio, InterruptionModeAndroid, InterruptionModeIOS } from "expo-av";

type TemplateAudioOption = {
  key: string;
  source: number;
};

const TEMPLATE_AUDIO: Record<string, TemplateAudioOption[]> = {
  sunny: [
    { key: "sunny_happy_1", source: require("../../assets/templates/sunny/happy_1.mp3") },
    { key: "sunny_happy_2", source: require("../../assets/templates/sunny/happy_2.mp3") },
    { key: "sunny_f0124_0_laughter", source: require("../../assets/templates/sunny/f0124_0_laughter.mp3") },
    { key: "sunny_f1299_0_laughter", source: require("../../assets/templates/sunny/f1299_0_laughter.mp3") },
    { key: "sunny_f1305_0_laughter", source: require("../../assets/templates/sunny/f1305_0_laughter.mp3") },
    { key: "sunny_m1382_0_laughter", source: require("../../assets/templates/sunny/m1382_0_laughter.mp3") },
    { key: "sunny_m1383_0_laughter", source: require("../../assets/templates/sunny/m1383_0_laughter.mp3") },
    { key: "sunny_m1389_0_laughter", source: require("../../assets/templates/sunny/m1389_0_laughter.mp3") },
    { key: "sunny_m1393_0_laughter", source: require("../../assets/templates/sunny/m1393_0_laughter.mp3") },
    { key: "sunny_m1394_0_laughter", source: require("../../assets/templates/sunny/m1394_0_laughter.mp3") },
  ],
  cackle: [
    { key: "cackle_chaos_2", source: require("../../assets/templates/cackle/chaos_2.mp3") },
    { key: "cackle_chaos_3", source: require("../../assets/templates/cackle/chaos_3.mp3") },
    { key: "cackle_f0525_0_laughter", source: require("../../assets/templates/cackle/f0525_0_laughter.mp3") },
    { key: "cackle_f0569_0_laughter", source: require("../../assets/templates/cackle/f0569_0_laughter.mp3") },
    { key: "cackle_f0642_0_laughter", source: require("../../assets/templates/cackle/f0642_0_laughter.mp3") },
    { key: "cackle_m2361_0_laughter", source: require("../../assets/templates/cackle/m2361_0_laughter.mp3") },
    { key: "cackle_m2534_0_laughter", source: require("../../assets/templates/cackle/m2534_0_laughter.mp3") },
    { key: "cackle_m2971_0_laughter", source: require("../../assets/templates/cackle/m2971_0_laughter.mp3") },
  ],
  breathy: [
    { key: "breathy_calm_1", source: require("../../assets/templates/breathy/calm_1.mp3") },
    { key: "breathy_calm_2", source: require("../../assets/templates/breathy/calm_2.mp3") },
    { key: "breathy_f0004_0_laughter", source: require("../../assets/templates/breathy/f0004_0_laughter.mp3") },
    { key: "breathy_f0010_0_laughter", source: require("../../assets/templates/breathy/f0010_0_laughter.mp3") },
    { key: "breathy_f0052_0_laughter", source: require("../../assets/templates/breathy/f0052_0_laughter.mp3") },
    { key: "breathy_f0074_0_laughter", source: require("../../assets/templates/breathy/f0074_0_laughter.mp3") },
    { key: "breathy_f0091_0_laughter", source: require("../../assets/templates/breathy/f0091_0_laughter.mp3") },
    { key: "breathy_f0118_0_laughter", source: require("../../assets/templates/breathy/f0118_0_laughter.mp3") },
    { key: "breathy_f0167_0_laughter", source: require("../../assets/templates/breathy/f0167_0_laughter.mp3") },
    { key: "breathy_f0739_0_laughter", source: require("../../assets/templates/breathy/f0739_0_laughter.mp3") },
    { key: "breathy_f0809_0_laughter", source: require("../../assets/templates/breathy/f0809_0_laughter.mp3") },
    { key: "breathy_f0916_0_laughter", source: require("../../assets/templates/breathy/f0916_0_laughter.mp3") },
    { key: "breathy_f0984_0_laughter", source: require("../../assets/templates/breathy/f0984_0_laughter.mp3") },
    { key: "breathy_f1103_0_laughter", source: require("../../assets/templates/breathy/f1103_0_laughter.mp3") },
    { key: "breathy_f1153_0_laughter", source: require("../../assets/templates/breathy/f1153_0_laughter.mp3") },
    { key: "breathy_f1297_0_laughter", source: require("../../assets/templates/breathy/f1297_0_laughter.mp3") },
    { key: "breathy_f1301_0_laughter", source: require("../../assets/templates/breathy/f1301_0_laughter.mp3") },
    { key: "breathy_f1874_0_laughter", source: require("../../assets/templates/breathy/f1874_0_laughter.mp3") },
    { key: "breathy_f1903_0_laughter", source: require("../../assets/templates/breathy/f1903_0_laughter.mp3") },
    { key: "breathy_m2340_0_laughter", source: require("../../assets/templates/breathy/m2340_0_laughter.mp3") },
    { key: "breathy_m2341_0_laughter", source: require("../../assets/templates/breathy/m2341_0_laughter.mp3") },
    { key: "breathy_m2348_0_laughter", source: require("../../assets/templates/breathy/m2348_0_laughter.mp3") },
    { key: "breathy_m2352_0_laughter", source: require("../../assets/templates/breathy/m2352_0_laughter.mp3") },
    { key: "breathy_m2353_0_laughter", source: require("../../assets/templates/breathy/m2353_0_laughter.mp3") },
    { key: "breathy_m2358_0_laughter", source: require("../../assets/templates/breathy/m2358_0_laughter.mp3") },
    { key: "breathy_m2362_0_laughter", source: require("../../assets/templates/breathy/m2362_0_laughter.mp3") },
    { key: "breathy_m2364_0_laughter", source: require("../../assets/templates/breathy/m2364_0_laughter.mp3") },
    { key: "breathy_m2453_0_laughter", source: require("../../assets/templates/breathy/m2453_0_laughter.mp3") },
    { key: "breathy_m2639_0_laughter", source: require("../../assets/templates/breathy/m2639_0_laughter.mp3") },
    { key: "breathy_m2932_0_laughter", source: require("../../assets/templates/breathy/m2932_0_laughter.mp3") },
    { key: "breathy_m3060_0_laughter", source: require("../../assets/templates/breathy/m3060_0_laughter.mp3") },
    { key: "breathy_m3252_0_laughter", source: require("../../assets/templates/breathy/m3252_0_laughter.mp3") },
    { key: "breathy_m3255_0_laughter", source: require("../../assets/templates/breathy/m3255_0_laughter.mp3") },
    { key: "breathy_m3259_0_laughter", source: require("../../assets/templates/breathy/m3259_0_laughter.mp3") },
    { key: "breathy_m3262_0_laughter", source: require("../../assets/templates/breathy/m3262_0_laughter.mp3") },
    { key: "breathy_m3263_0_laughter", source: require("../../assets/templates/breathy/m3263_0_laughter.mp3") },
    { key: "breathy_m3266_0_laughter", source: require("../../assets/templates/breathy/m3266_0_laughter.mp3") },
    { key: "breathy_m3360_0_laughter", source: require("../../assets/templates/breathy/m3360_0_laughter.mp3") },
    { key: "breathy_sad_1", source: require("../../assets/templates/breathy/sad_1.mp3") },
  ],
};

const DAILY_AUDIO: Record<string, TemplateAudioOption[]> = {
  happy: [
    { key: "daily_happy_happy_1", source: require("../../assets/daily_moods/happy/happy_1.mp3") },
    { key: "daily_happy_happy_2", source: require("../../assets/daily_moods/happy/happy_2.mp3") },
    { key: "daily_happy_f0124_0_laughter", source: require("../../assets/daily_moods/happy/f0124_0_laughter.mp3") },
    { key: "daily_happy_f1299_0_laughter", source: require("../../assets/daily_moods/happy/f1299_0_laughter.mp3") },
    { key: "daily_happy_f1305_0_laughter", source: require("../../assets/daily_moods/happy/f1305_0_laughter.mp3") },
    { key: "daily_happy_m1382_0_laughter", source: require("../../assets/daily_moods/happy/m1382_0_laughter.mp3") },
    { key: "daily_happy_m1383_0_laughter", source: require("../../assets/daily_moods/happy/m1383_0_laughter.mp3") },
    { key: "daily_happy_m1389_0_laughter", source: require("../../assets/daily_moods/happy/m1389_0_laughter.mp3") },
    { key: "daily_happy_m1393_0_laughter", source: require("../../assets/daily_moods/happy/m1393_0_laughter.mp3") },
    { key: "daily_happy_m1394_0_laughter", source: require("../../assets/daily_moods/happy/m1394_0_laughter.mp3") },
  ],
  calm: [
    { key: "daily_calm_calm_1", source: require("../../assets/daily_moods/calm/calm_1.mp3") },
    { key: "daily_calm_f0052_0_laughter", source: require("../../assets/daily_moods/calm/f0052_0_laughter.mp3") },
    { key: "daily_calm_f0739_0_laughter", source: require("../../assets/daily_moods/calm/f0739_0_laughter.mp3") },
    { key: "daily_calm_f0809_0_laughter", source: require("../../assets/daily_moods/calm/f0809_0_laughter.mp3") },
    { key: "daily_calm_f0916_0_laughter", source: require("../../assets/daily_moods/calm/f0916_0_laughter.mp3") },
    { key: "daily_calm_f0984_0_laughter", source: require("../../assets/daily_moods/calm/f0984_0_laughter.mp3") },
    { key: "daily_calm_f1103_0_laughter", source: require("../../assets/daily_moods/calm/f1103_0_laughter.mp3") },
    { key: "daily_calm_f1153_0_laughter", source: require("../../assets/daily_moods/calm/f1153_0_laughter.mp3") },
    { key: "daily_calm_m3252_0_laughter", source: require("../../assets/daily_moods/calm/m3252_0_laughter.mp3") },
    { key: "daily_calm_m3255_0_laughter", source: require("../../assets/daily_moods/calm/m3255_0_laughter.mp3") },
    { key: "daily_calm_m3259_0_laughter", source: require("../../assets/daily_moods/calm/m3259_0_laughter.mp3") },
    { key: "daily_calm_m3262_0_laughter", source: require("../../assets/daily_moods/calm/m3262_0_laughter.mp3") },
    { key: "daily_calm_m3263_0_laughter", source: require("../../assets/daily_moods/calm/m3263_0_laughter.mp3") },
    { key: "daily_calm_m3266_0_laughter", source: require("../../assets/daily_moods/calm/m3266_0_laughter.mp3") },
  ],
  chaos: [
    { key: "daily_chaos_calm_2", source: require("../../assets/daily_moods/chaos/calm_2.mp3") },
    { key: "daily_chaos_chaos_2", source: require("../../assets/daily_moods/chaos/chaos_2.mp3") },
    { key: "daily_chaos_chaos_3", source: require("../../assets/daily_moods/chaos/chaos_3.mp3") },
    { key: "daily_chaos_f0525_0_laughter", source: require("../../assets/daily_moods/chaos/f0525_0_laughter.mp3") },
    { key: "daily_chaos_f0569_0_laughter", source: require("../../assets/daily_moods/chaos/f0569_0_laughter.mp3") },
    { key: "daily_chaos_f0642_0_laughter", source: require("../../assets/daily_moods/chaos/f0642_0_laughter.mp3") },
    { key: "daily_chaos_m2361_0_laughter", source: require("../../assets/daily_moods/chaos/m2361_0_laughter.mp3") },
    { key: "daily_chaos_m2534_0_laughter", source: require("../../assets/daily_moods/chaos/m2534_0_laughter.mp3") },
    { key: "daily_chaos_m2971_0_laughter", source: require("../../assets/daily_moods/chaos/m2971_0_laughter.mp3") },
  ],
  sad: [
    { key: "daily_sad_sad_1", source: require("../../assets/daily_moods/sad/sad_1.mp3") },
    { key: "daily_sad_f0008_0_laughter", source: require("../../assets/daily_moods/sad/f0008_0_laughter.mp3") },
    { key: "daily_sad_f0010_0_laughter", source: require("../../assets/daily_moods/sad/f0010_0_laughter.mp3") },
    { key: "daily_sad_f0074_0_laughter", source: require("../../assets/daily_moods/sad/f0074_0_laughter.mp3") },
    { key: "daily_sad_f1297_0_laughter", source: require("../../assets/daily_moods/sad/f1297_0_laughter.mp3") },
    { key: "daily_sad_f1301_0_laughter", source: require("../../assets/daily_moods/sad/f1301_0_laughter.mp3") },
    { key: "daily_sad_m2340_0_laughter", source: require("../../assets/daily_moods/sad/m2340_0_laughter.mp3") },
    { key: "daily_sad_m2341_0_laughter", source: require("../../assets/daily_moods/sad/m2341_0_laughter.mp3") },
    { key: "daily_sad_m2348_0_laughter", source: require("../../assets/daily_moods/sad/m2348_0_laughter.mp3") },
    { key: "daily_sad_m2352_0_laughter", source: require("../../assets/daily_moods/sad/m2352_0_laughter.mp3") },
    { key: "daily_sad_m2353_0_laughter", source: require("../../assets/daily_moods/sad/m2353_0_laughter.mp3") },
    { key: "daily_sad_m2358_0_laughter", source: require("../../assets/daily_moods/sad/m2358_0_laughter.mp3") },
    { key: "daily_sad_m2362_0_laughter", source: require("../../assets/daily_moods/sad/m2362_0_laughter.mp3") },
    { key: "daily_sad_m2364_0_laughter", source: require("../../assets/daily_moods/sad/m2364_0_laughter.mp3") },
  ],
  exhausted: [
    { key: "daily_exhausted_f0004_0_laughter", source: require("../../assets/daily_moods/exhausted/f0004_0_laughter.mp3") },
    { key: "daily_exhausted_f0091_0_laughter", source: require("../../assets/daily_moods/exhausted/f0091_0_laughter.mp3") },
    { key: "daily_exhausted_f0118_0_laughter", source: require("../../assets/daily_moods/exhausted/f0118_0_laughter.mp3") },
    { key: "daily_exhausted_f0167_0_laughter", source: require("../../assets/daily_moods/exhausted/f0167_0_laughter.mp3") },
    { key: "daily_exhausted_f1874_0_laughter", source: require("../../assets/daily_moods/exhausted/f1874_0_laughter.mp3") },
    { key: "daily_exhausted_f1903_0_laughter", source: require("../../assets/daily_moods/exhausted/f1903_0_laughter.mp3") },
    { key: "daily_exhausted_m2453_0_laughter", source: require("../../assets/daily_moods/exhausted/m2453_0_laughter.mp3") },
    { key: "daily_exhausted_m2639_0_laughter", source: require("../../assets/daily_moods/exhausted/m2639_0_laughter.mp3") },
    { key: "daily_exhausted_m2932_0_laughter", source: require("../../assets/daily_moods/exhausted/m2932_0_laughter.mp3") },
    { key: "daily_exhausted_m3060_0_laughter", source: require("../../assets/daily_moods/exhausted/m3060_0_laughter.mp3") },
    { key: "daily_exhausted_m3259_0_laughter", source: require("../../assets/daily_moods/exhausted/m3259_0_laughter.mp3") },
    { key: "daily_exhausted_m3360_0_laughter", source: require("../../assets/daily_moods/exhausted/m3360_0_laughter.mp3") },
  ],
};

const AUDIO_BY_KEY = Object.values(TEMPLATE_AUDIO)
  .flat()
  .concat(Object.values(DAILY_AUDIO).flat())
  .reduce<Record<string, number>>((acc, item) => {
    acc[item.key] = item.source;
    return acc;
  }, {});

export const pickRandomTemplateAudioKey = (templateId: string): string => {
  const options = TEMPLATE_AUDIO[templateId];
  if (!options || options.length === 0) {
    throw new Error("Aucun audio template pour cet identifiant.");
  }
  const index = Math.floor(Math.random() * options.length);
  return options[index].key;
};

export const pickRandomDailyAudioKey = (moodId: string): string => {
  const options = DAILY_AUDIO[moodId];
  if (!options || options.length === 0) {
    throw new Error("Aucun audio pour ce mood.");
  }
  const index = Math.floor(Math.random() * options.length);
  return options[index].key;
};

export const playTemplateAudioByKey = async (
  audioKey: string,
  previousSound?: Audio.Sound | null,
  options?: { loop?: boolean }
): Promise<Audio.Sound> => {
  if (previousSound) {
    await previousSound.unloadAsync();
  }
  const source = AUDIO_BY_KEY[audioKey];
  if (!source) {
    throw new Error("Audio template introuvable.");
  }
  await Audio.setAudioModeAsync({
    allowsRecordingIOS: false,
    playsInSilentModeIOS: true,
    interruptionModeIOS: InterruptionModeIOS.MixWithOthers,
    interruptionModeAndroid: InterruptionModeAndroid.DuckOthers,
    shouldDuckAndroid: true,
  });
  const shouldLoop = options?.loop ?? false;
  const { sound } = await Audio.Sound.createAsync(source, {
    shouldPlay: true,
    isLooping: shouldLoop,
  });
  if (!shouldLoop) {
    sound.setOnPlaybackStatusUpdate((status) => {
      if ("didJustFinish" in status && status.didJustFinish) {
        sound.unloadAsync();
      }
    });
  }
  return sound;
};
