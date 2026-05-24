import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Easing,
  Alert,
} from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import { VoiceService } from '../services/voice';
import { Audio } from 'expo-av';

interface VoiceAssistantProps {
  onTranscript: (text: string) => void;
  disabled?: boolean;
  size?: 'small' | 'medium' | 'large';
}

export function VoiceAssistant({
  onTranscript,
  disabled = false,
  size = 'large',
}: VoiceAssistantProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [recordingRef, setRecordingRef] = useState<Audio.Recording | null>(null);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseOpacity = useRef(new Animated.Value(1)).current;

  const buttonSizes = {
    small: { button: 56, icon: 24, ringSize: 70 },
    medium: { button: 68, icon: 32, ringSize: 85 },
    large: { button: 88, icon: 44, ringSize: 110 },
  };

  const { button: buttonSize, icon: iconSize, ringSize } = buttonSizes[size];

  const startPulse = useCallback(() => {
    Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(pulseAnim, {
            toValue: 1.35,
            duration: 600,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseOpacity, {
            toValue: 0.3,
            duration: 600,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 600,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseOpacity, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
        ]),
      ])
    ).start();
  }, [pulseAnim, pulseOpacity]);

  const stopPulse = useCallback(() => {
    pulseAnim.stopAnimation(() => {
      Animated.timing(pulseAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
    });
    pulseOpacity.stopAnimation(() => {
      Animated.timing(pulseOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
    });
  }, [pulseAnim, pulseOpacity]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recordingRef) {
        recordingRef.stopAndUnloadAsync().catch(() => {});
      }
    };
  }, [recordingRef]);

  const handleStartRecording = async () => {
    if (disabled || isProcessing) return;

    try {
      const recording = await VoiceService.startRecording();
      setRecordingRef(recording);
      setIsRecording(true);
      startPulse();
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'No se pudo acceder al micrófono';
      Alert.alert(
        'Permiso de Micrófono',
        `${message}\n\nVaya a Configuración > Aplicaciones > Salud+ > Permisos para activar el micrófono.`,
        [{ text: 'Entendido', style: 'default' }]
      );
    }
  };

  const handleStopRecording = async () => {
    if (!recordingRef) return;

    setIsRecording(false);
    stopPulse();
    setIsProcessing(true);

    try {
      const uri = await VoiceService.stopRecording(recordingRef);
      setRecordingRef(null);
      onTranscript(uri); // Return URI to parent; parent will transcribe
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Error al procesar el audio';
      Alert.alert('Error', message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePress = () => {
    if (isRecording) {
      handleStopRecording();
    } else {
      handleStartRecording();
    }
  };

  const isDisabledState = disabled || isProcessing;

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.micWrapper,
          { width: ringSize + 20, height: ringSize + 20 },
        ]}
      >
        {/* Outer pulse ring */}
        {isRecording && (
          <Animated.View
            style={[
              styles.pulseRing,
              {
                width: ringSize,
                height: ringSize,
                borderRadius: ringSize / 2,
                transform: [{ scale: pulseAnim }],
                opacity: pulseOpacity,
              },
            ]}
          />
        )}

        {/* Main mic button */}
        <TouchableOpacity
          onPress={handlePress}
          disabled={isDisabledState}
          activeOpacity={0.75}
          style={[
            styles.micButton,
            {
              width: buttonSize,
              height: buttonSize,
              borderRadius: buttonSize / 2,
            },
            isRecording && styles.micButtonRecording,
            isDisabledState && styles.micButtonDisabled,
          ]}
        >
          {isProcessing ? (
            <ActivityIndicator color="#FFFFFF" size={iconSize - 10} />
          ) : (
            <Text style={[styles.micIcon, { fontSize: iconSize }]}>
              {isRecording ? '⏹' : '🎤'}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <Text style={styles.statusText}>
        {isProcessing
          ? 'Procesando...'
          : isRecording
          ? '🔴 Grabando... toque para enviar'
          : 'Toque para hablar'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 12,
  },
  micWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  pulseRing: {
    position: 'absolute',
    backgroundColor: '#E74C3C',
    opacity: 0.3,
  },
  micButton: {
    backgroundColor: '#4A90D9',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#4A90D9',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 10,
  },
  micButtonRecording: {
    backgroundColor: '#E74C3C',
    shadowColor: '#E74C3C',
  },
  micButtonDisabled: {
    backgroundColor: '#BDC3C7',
    shadowOpacity: 0,
    elevation: 0,
  },
  micIcon: {
    lineHeight: undefined,
  },
  statusText: {
    fontSize: 16,
    color: '#7F8C8D',
    fontWeight: '500',
    textAlign: 'center',
  },
});
