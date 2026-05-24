import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Alert,
  StatusBar,
  Platform,
} from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import { useLocalSearchParams, router } from 'expo-router';
import {
  createAgoraRtcEngine,
  IRtcEngine,
  ChannelProfileType,
  ClientRoleType,
  RtcSurfaceView,
  VideoSourceType,
} from 'react-native-agora';
import { Camera } from 'expo-camera';
import { Audio } from 'expo-av';
import { telemedicineApi } from '../../src/services/api';

const APP_ID = process.env.EXPO_PUBLIC_AGORA_APP_ID || '';

export default function TelecallScreen() {
  const { channelId } = useLocalSearchParams<{ channelId: string }>();

  const agoraEngineRef = useRef<IRtcEngine | null>(null);
  const [isJoined, setIsJoined] = useState(false);
  const [remoteUid, setRemoteUid] = useState<number | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [callDuration, setCallDuration] = useState(0);

  const localUid = Math.floor(Math.random() * 100000);

  // Call duration timer
  useEffect(() => {
    let timer: ReturnType<typeof setInterval>;
    if (isJoined) {
      timer = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isJoined]);

  const formatDuration = (seconds: number): string => {
    const m = Math.floor(seconds / 60)
      .toString()
      .padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const requestPermissions = async (): Promise<boolean> => {
    const { status: cameraStatus } = await Camera.requestCameraPermissionsAsync();
    const { status: audioStatus } = await Audio.requestPermissionsAsync();
    return cameraStatus === 'granted' && audioStatus === 'granted';
  };

  const initAgora = async () => {
    if (!channelId) {
      setError('Canal de videollamada no válido');
      setIsLoading(false);
      return;
    }

    const hasPermissions = await requestPermissions();
    if (!hasPermissions) {
      setError(
        'Se necesitan permisos de cámara y micrófono para la videollamada.'
      );
      setIsLoading(false);
      return;
    }

    try {
      // Get token from backend
      const tokenResponse = await telemedicineApi.generateToken(channelId, localUid);
      const token = tokenResponse.success ? tokenResponse.data.token : null;

      // Initialize Agora engine
      const engine = createAgoraRtcEngine();
      agoraEngineRef.current = engine;

      engine.initialize({
        appId: APP_ID,
        channelProfile: ChannelProfileType.ChannelProfileCommunication,
      });

      // Set up event handlers
      engine.registerEventHandler({
        onJoinChannelSuccess: () => {
          setIsJoined(true);
          setIsLoading(false);
        },
        onUserJoined: (connection, uid) => {
          setRemoteUid(uid);
        },
        onUserOffline: (connection, uid) => {
          if (uid === remoteUid) {
            setRemoteUid(null);
          }
        },
        onError: (err, msg) => {
          console.error('Agora error:', err, msg);
          setError(`Error en la videollamada: ${msg}`);
          setIsLoading(false);
        },
      });

      // Enable video
      engine.enableVideo();
      engine.startPreview();

      // Join channel
      engine.joinChannel(token || '', channelId, localUid, {
        clientRoleType: ClientRoleType.ClientRoleBroadcaster,
        publishMicrophoneTrack: true,
        publishCameraTrack: true,
        autoSubscribeAudio: true,
        autoSubscribeVideo: true,
      });
    } catch (err) {
      console.error('Error initializing Agora:', err);
      setError('No se pudo inicializar la videollamada.');
      setIsLoading(false);
    }
  };

  useEffect(() => {
    initAgora();

    return () => {
      cleanup();
    };
  }, []);

  const cleanup = () => {
    if (agoraEngineRef.current) {
      agoraEngineRef.current.leaveChannel();
      agoraEngineRef.current.release();
      agoraEngineRef.current = null;
    }
  };

  const toggleMute = () => {
    if (agoraEngineRef.current) {
      agoraEngineRef.current.muteLocalAudioStream(!isMuted);
      setIsMuted(!isMuted);
    }
  };

  const toggleCamera = () => {
    if (agoraEngineRef.current) {
      agoraEngineRef.current.muteLocalVideoStream(!isCameraOff);
      setIsCameraOff(!isCameraOff);
    }
  };

  const switchCamera = () => {
    if (agoraEngineRef.current) {
      agoraEngineRef.current.switchCamera();
    }
  };

  const handleEndCall = () => {
    Alert.alert(
      'Terminar Llamada',
      '¿Desea terminar la videollamada?',
      [
        { text: 'Continuar', style: 'cancel' },
        {
          text: 'Terminar',
          style: 'destructive',
          onPress: () => {
            cleanup();
            router.back();
          },
        },
      ]
    );
  };

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.errorTitle}>Error en Videollamada</Text>
        <Text style={styles.errorMessage}>{error}</Text>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>Volver</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FFFFFF" />
        <Text style={styles.loadingText}>Conectando videollamada...</Text>
        <Text style={styles.loadingSubtext}>Canal: {channelId}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000000" />

      {/* Remote Video (full screen) */}
      {remoteUid !== null ? (
        <RtcSurfaceView
          canvas={{ uid: remoteUid, sourceType: VideoSourceType.VideoSourceRemote }}
          style={styles.remoteVideo}
        />
      ) : (
        <View style={styles.waitingContainer}>
          <Text style={styles.waitingIcon}>👨‍⚕️</Text>
          <Text style={styles.waitingText}>Esperando al médico...</Text>
          <ActivityIndicator color="#FFFFFF" style={{ marginTop: 16 }} />
        </View>
      )}

      {/* Local video (picture-in-picture) */}
      {!isCameraOff && (
        <View style={styles.localVideoContainer}>
          <RtcSurfaceView
            canvas={{ uid: 0, sourceType: VideoSourceType.VideoSourceCamera }}
            style={styles.localVideo}
          />
        </View>
      )}

      {/* Top bar */}
      <View style={styles.topBar}>
        <View style={styles.callInfo}>
          <View style={styles.callIndicator} />
          <Text style={styles.callDuration}>{formatDuration(callDuration)}</Text>
        </View>
        <TouchableOpacity onPress={switchCamera} style={styles.switchCamButton}>
          <Text style={styles.controlIcon}>🔄</Text>
        </TouchableOpacity>
      </View>

      {/* Bottom controls */}
      <View style={styles.controlsContainer}>
        <TouchableOpacity
          style={[styles.controlButton, isMuted && styles.controlButtonActive]}
          onPress={toggleMute}
        >
          <Text style={styles.controlIcon}>{isMuted ? '🔇' : '🎤'}</Text>
          <Text style={styles.controlLabel}>{isMuted ? 'Activar' : 'Silenciar'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.endCallButton} onPress={handleEndCall}>
          <Text style={styles.endCallIcon}>📵</Text>
          <Text style={styles.endCallLabel}>Terminar</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.controlButton, isCameraOff && styles.controlButtonActive]}
          onPress={toggleCamera}
        >
          <Text style={styles.controlIcon}>{isCameraOff ? '📷' : '📹'}</Text>
          <Text style={styles.controlLabel}>{isCameraOff ? 'Activar' : 'Cámara'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1A1A2E',
  },
  remoteVideo: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0D0D1A',
  },
  waitingContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0D0D1A',
  },
  waitingIcon: {
    fontSize: 80,
    marginBottom: 16,
  },
  waitingText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '600',
  },
  localVideoContainer: {
    position: 'absolute',
    bottom: 120,
    right: 20,
    width: 110,
    height: 160,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 10,
  },
  localVideo: {
    flex: 1,
    backgroundColor: '#2C2C3E',
  },
  topBar: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  callInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  callIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#E74C3C',
  },
  callDuration: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  switchCamButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  controlsContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 50 : 30,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 24,
    paddingHorizontal: 30,
  },
  controlButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 16,
    minWidth: 80,
  },
  controlButtonActive: {
    backgroundColor: 'rgba(231,76,60,0.4)',
  },
  controlIcon: {
    fontSize: 28,
    marginBottom: 4,
  },
  controlLabel: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  endCallButton: {
    alignItems: 'center',
    backgroundColor: '#E74C3C',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 18,
    minWidth: 90,
    shadowColor: '#E74C3C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 8,
  },
  endCallIcon: {
    fontSize: 32,
    marginBottom: 4,
  },
  endCallLabel: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0D0D1A',
    gap: 16,
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '600',
  },
  loadingSubtext: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 14,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0D0D1A',
    padding: 32,
    gap: 12,
  },
  errorIcon: {
    fontSize: 56,
  },
  errorTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
  },
  errorMessage: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
  backButton: {
    marginTop: 16,
    paddingHorizontal: 28,
    paddingVertical: 14,
    backgroundColor: '#4A90D9',
    borderRadius: 14,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
});
