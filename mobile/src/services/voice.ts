import { Audio } from 'expo-av';

let currentRecording: Audio.Recording | null = null;
let currentSound: Audio.Sound | null = null;

const startRecording = async (): Promise<Audio.Recording> => {
  // Request microphone permissions
  const { status } = await Audio.requestPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Se necesita permiso para usar el micrófono.');
  }

  // Unload any existing sound
  if (currentSound) {
    try {
      await currentSound.unloadAsync();
    } catch (_) {
      // ignore
    }
    currentSound = null;
  }

  // Stop any existing recording
  if (currentRecording) {
    try {
      await currentRecording.stopAndUnloadAsync();
    } catch (_) {
      // ignore
    }
    currentRecording = null;
  }

  // Configure audio session for recording
  await Audio.setAudioModeAsync({
    allowsRecordingIOS: true,
    playsInSilentModeIOS: true,
    staysActiveInBackground: false,
    shouldDuckAndroid: true,
  });

  const recordingOptions: Audio.RecordingOptions = {
    android: {
      extension: '.m4a',
      outputFormat: Audio.AndroidOutputFormat.MPEG_4,
      audioEncoder: Audio.AndroidAudioEncoder.AAC,
      sampleRate: 44100,
      numberOfChannels: 2,
      bitRate: 128000,
    },
    ios: {
      extension: '.m4a',
      outputFormat: Audio.IOSOutputFormat.MPEG4AAC,
      audioQuality: Audio.IOSAudioQuality.HIGH,
      sampleRate: 44100,
      numberOfChannels: 2,
      bitRate: 128000,
      linearPCMBitDepth: 16,
      linearPCMIsBigEndian: false,
      linearPCMIsFloat: false,
    },
    web: {
      mimeType: 'audio/webm',
      bitsPerSecond: 128000,
    },
  };

  const { recording } = await Audio.Recording.createAsync(recordingOptions);
  currentRecording = recording;
  return recording;
};

const stopRecording = async (recording: Audio.Recording): Promise<string> => {
  await recording.stopAndUnloadAsync();

  // Restore audio mode for playback
  await Audio.setAudioModeAsync({
    allowsRecordingIOS: false,
    playsInSilentModeIOS: true,
    staysActiveInBackground: false,
    shouldDuckAndroid: true,
  });

  const uri = recording.getURI();
  if (!uri) {
    throw new Error('No se pudo obtener el archivo de audio grabado.');
  }

  currentRecording = null;
  return uri;
};

const playAudio = async (uri: string): Promise<void> => {
  // Unload any currently playing sound
  if (currentSound) {
    try {
      await currentSound.unloadAsync();
    } catch (_) {
      // ignore
    }
    currentSound = null;
  }

  await Audio.setAudioModeAsync({
    allowsRecordingIOS: false,
    playsInSilentModeIOS: true,
    staysActiveInBackground: false,
    shouldDuckAndroid: false,
  });

  const { sound } = await Audio.Sound.createAsync(
    { uri },
    { shouldPlay: true }
  );

  currentSound = sound;

  return new Promise((resolve, reject) => {
    sound.setOnPlaybackStatusUpdate((status) => {
      if (!status.isLoaded) return;
      if (status.didJustFinish) {
        sound
          .unloadAsync()
          .then(() => {
            currentSound = null;
            resolve();
          })
          .catch(reject);
      }
    });
  });
};

const stopPlayback = async (): Promise<void> => {
  if (currentSound) {
    try {
      await currentSound.stopAsync();
      await currentSound.unloadAsync();
    } catch (_) {
      // ignore
    }
    currentSound = null;
  }
};

const isRecording = (): boolean => {
  return currentRecording !== null;
};

export const VoiceService = {
  startRecording,
  stopRecording,
  playAudio,
  stopPlayback,
  isRecording,
};
