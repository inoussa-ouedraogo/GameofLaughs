import { Audio, InterruptionModeAndroid, InterruptionModeIOS } from "expo-av";
import { deleteAsync } from "expo-file-system/legacy";

import { MeterSample } from "../types";

export type RecordingResult = {
  uri: string;
  samples: MeterSample[];
  durationMs: number;
};

let recording: Audio.Recording | null = null;
let samples: MeterSample[] = [];
let recordingStart = 0;

const DEFAULT_DB_FLOOR = -60;

export const requestAudioPermissions = async (): Promise<boolean> => {
  const response = await Audio.requestPermissionsAsync();
  return response.status === "granted";
};

export const startRecording = async (
  onMeterUpdate?: (db: number, t: number) => void
): Promise<void> => {
  const granted = await requestAudioPermissions();
  if (!granted) {
    throw new Error("Microphone permission not granted.");
  }

  await Audio.setAudioModeAsync({
    allowsRecordingIOS: true,
    playsInSilentModeIOS: true,
    interruptionModeIOS: InterruptionModeIOS.MixWithOthers,
    interruptionModeAndroid: InterruptionModeAndroid.DuckOthers,
    shouldDuckAndroid: true,
  });

  const instance = new Audio.Recording();
  const options: Audio.RecordingOptions = {
    ...Audio.RecordingOptionsPresets.HIGH_QUALITY,
    isMeteringEnabled: true,
  };

  await instance.prepareToRecordAsync(options);
  await instance.setProgressUpdateInterval(100);

  samples = [];
  recordingStart = Date.now();

  instance.setOnRecordingStatusUpdate((status) => {
    if (!status.isRecording) {
      return;
    }
    const db = status.metering ?? DEFAULT_DB_FLOOR;
    const t = status.durationMillis ?? Date.now() - recordingStart;
    samples.push({ t, db });
    if (onMeterUpdate) {
      onMeterUpdate(db, t);
    }
  });

  await instance.startAsync();
  recording = instance;
};

export const stopRecording = async (): Promise<RecordingResult> => {
  if (!recording) {
    throw new Error("Recording not started.");
  }
  const instance = recording;
  recording = null;

  await instance.stopAndUnloadAsync();
  const status = await instance.getStatusAsync();
  const durationMs = status.durationMillis ?? 0;
  const uri = instance.getURI();
  if (!uri) {
    throw new Error("Recording URI missing.");
  }
  return {
    uri,
    samples,
    durationMs,
  };
};

export const deleteRecording = async (uri: string): Promise<void> => {
  await deleteAsync(uri, { idempotent: true });
};
