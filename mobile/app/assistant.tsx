import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  Animated,
  Easing,
  Alert,
} from 'react-native';
import { Text, TextInput, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useAuthStore } from '../src/store/auth.store';
import { assistantApi } from '../src/services/api';
import { VoiceService } from '../src/services/voice';
import { AssistantMessage } from '../src/types';
import { Audio } from 'expo-av';

export default function AssistantScreen() {
  const { patient } = useAuthStore();
  const scrollViewRef = useRef<ScrollView>(null);

  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      role: 'model',
      text: `Hola${patient?.firstName ? `, ${patient.firstName}` : ''}! 👋 Soy su asistente de salud. Puede hablar conmigo o escribirme para:\n\n• Consultar sus medicamentos\n• Agendar o revisar citas\n• Hacer preguntas sobre su salud\n• Recordar síntomas para su médico\n\n¿En qué le puedo ayudar hoy?`,
      timestamp: new Date().toISOString(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [recordingRef, setRecordingRef] = useState<Audio.Recording | null>(null);

  // Pulse animation for microphone
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseOpacity = useRef(new Animated.Value(1)).current;

  const startPulse = useCallback(() => {
    Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(pulseAnim, {
            toValue: 1.3,
            duration: 700,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseOpacity, {
            toValue: 0.4,
            duration: 700,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 700,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseOpacity, {
            toValue: 1,
            duration: 700,
            useNativeDriver: true,
          }),
        ]),
      ])
    ).start();
  }, [pulseAnim, pulseOpacity]);

  const stopPulse = useCallback(() => {
    pulseAnim.stopAnimation();
    pulseOpacity.stopAnimation();
    pulseAnim.setValue(1);
    pulseOpacity.setValue(1);
  }, [pulseAnim, pulseOpacity]);

  const scrollToBottom = () => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const addMessage = (role: 'user' | 'model', text: string) => {
    setMessages((prev) => [
      ...prev,
      { role, text, timestamp: new Date().toISOString() },
    ]);
  };

  const sendMessage = async (text: string) => {
    if (!text.trim() || isProcessing) return;

    const userMessage = text.trim();
    addMessage('user', userMessage);
    setInputText('');
    setIsProcessing(true);

    try {
      const response = await assistantApi.chat(
        userMessage,
        conversationId,
        patient?.id
      );

      if (response.success) {
        addMessage('model', response.data.response);

        if (response.data.conversationId) {
          setConversationId(response.data.conversationId);
        }

        // Handle intents from backend
        if (response.data.intent) {
          handleIntent(response.data.intent, response.data.data);
        }
      } else {
        addMessage(
          'model',
          'Lo siento, hubo un error. Por favor intente de nuevo.'
        );
      }
    } catch (error) {
      addMessage(
        'model',
        'No pude procesar su mensaje. Verifique su conexión a internet.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleIntent = (intent: string, data?: Record<string, unknown>) => {
    if (intent === 'SCHEDULE_APPOINTMENT') {
      setTimeout(() => {
        Alert.alert(
          'Agendar Cita',
          '¿Desea ir a la pantalla de citas para agendar?',
          [
            { text: 'No, gracias', style: 'cancel' },
            {
              text: 'Sí, ir ahora',
              onPress: () => router.push('/(tabs)/appointments'),
            },
          ]
        );
      }, 1000);
    } else if (intent === 'VIEW_MEDICATIONS') {
      setTimeout(() => {
        Alert.alert(
          'Ver Medicamentos',
          '¿Desea ver sus medicamentos?',
          [
            { text: 'No', style: 'cancel' },
            {
              text: 'Sí',
              onPress: () => router.push('/(tabs)/medications'),
            },
          ]
        );
      }, 1000);
    }
  };

  const handleStartRecording = async () => {
    try {
      const recording = await VoiceService.startRecording();
      setRecordingRef(recording);
      setIsRecording(true);
      startPulse();
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'No se pudo iniciar la grabación';
      Alert.alert('Error de Micrófono', message);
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

      addMessage('user', '🎤 [Mensaje de voz]');

      // Transcribe the audio
      const transcribeResponse = await assistantApi.transcribeAudio(uri);

      if (transcribeResponse.success && transcribeResponse.data.text) {
        const transcribedText = transcribeResponse.data.text;
        // Replace the voice message with transcription
        setMessages((prev) => {
          const updated = [...prev];
          // Find last user message index (backward search for compatibility)
          let lastUserMsg = -1;
          for (let i = updated.length - 1; i >= 0; i--) {
            if (updated[i].role === 'user') {
              lastUserMsg = i;
              break;
            }
          }
          if (lastUserMsg >= 0) {
            updated[lastUserMsg] = {
              ...updated[lastUserMsg],
              text: `🎤 "${transcribedText}"`,
            };
          }
          return updated;
        });

        // Send transcription to assistant
        setIsProcessing(true);
        const chatResponse = await assistantApi.chat(
          transcribedText,
          conversationId,
          patient?.id
        );

        if (chatResponse.success) {
          addMessage('model', chatResponse.data.response);
          if (chatResponse.data.conversationId) {
            setConversationId(chatResponse.data.conversationId);
          }
          if (chatResponse.data.intent) {
            handleIntent(chatResponse.data.intent, chatResponse.data.data);
          }
        }
      } else {
        addMessage(
          'model',
          'No pude entender el audio. ¿Puede repetirlo más claro o escribirme?'
        );
      }
    } catch (error) {
      addMessage(
        'model',
        'Hubo un error al procesar su mensaje de voz. Por favor intente de nuevo.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMicPress = () => {
    if (isRecording) {
      handleStopRecording();
    } else {
      handleStartRecording();
    }
  };

  const renderMessage = (message: AssistantMessage, index: number) => {
    const isUser = message.role === 'user';
    const timeStr = message.timestamp
      ? format(new Date(message.timestamp), 'HH:mm', { locale: es })
      : '';

    return (
      <View
        key={index}
        style={[
          styles.messageWrapper,
          isUser ? styles.userMessageWrapper : styles.assistantMessageWrapper,
        ]}
      >
        {!isUser && (
          <View style={styles.assistantAvatar}>
            <Text style={styles.assistantAvatarIcon}>🤖</Text>
          </View>
        )}
        <View
          style={[
            styles.messageBubble,
            isUser ? styles.userBubble : styles.assistantBubble,
          ]}
        >
          <Text
            style={[
              styles.messageText,
              isUser ? styles.userMessageText : styles.assistantMessageText,
            ]}
          >
            {message.text}
          </Text>
          {timeStr ? (
            <Text
              style={[
                styles.messageTime,
                isUser ? styles.userMessageTime : styles.assistantMessageTime,
              ]}
            >
              {timeStr}
            </Text>
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        {/* Messages */}
        <ScrollView
          ref={scrollViewRef}
          style={styles.messagesContainer}
          contentContainerStyle={styles.messagesContent}
          showsVerticalScrollIndicator={false}
        >
          {messages.map((msg, idx) => renderMessage(msg, idx))}

          {isProcessing && (
            <View style={[styles.messageWrapper, styles.assistantMessageWrapper]}>
              <View style={styles.assistantAvatar}>
                <Text style={styles.assistantAvatarIcon}>🤖</Text>
              </View>
              <View style={[styles.messageBubble, styles.assistantBubble, styles.typingBubble]}>
                <View style={styles.typingIndicator}>
                  <ActivityIndicator size="small" color="#4A90D9" />
                  <Text style={styles.processingText}>Procesando...</Text>
                </View>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Microphone Button */}
        <View style={styles.micSection}>
          <Text style={styles.micInstruction}>
            {isRecording
              ? '🔴 Hablando... Toque para enviar'
              : 'Toque para hablar'}
          </Text>

          <View style={styles.micButtonWrapper}>
            {/* Pulse ring */}
            {isRecording && (
              <Animated.View
                style={[
                  styles.pulseRing,
                  {
                    transform: [{ scale: pulseAnim }],
                    opacity: pulseOpacity,
                  },
                ]}
              />
            )}
            <TouchableOpacity
              style={[
                styles.micButton,
                isRecording && styles.micButtonRecording,
                isProcessing && styles.micButtonDisabled,
              ]}
              onPress={handleMicPress}
              disabled={isProcessing}
              activeOpacity={0.8}
            >
              <Text style={styles.micIcon}>{isRecording ? '⏹' : '🎤'}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Text Input */}
        <View style={styles.inputRow}>
          <TextInput
            value={inputText}
            onChangeText={setInputText}
            placeholder="Escriba su mensaje..."
            mode="outlined"
            style={styles.textInput}
            contentStyle={styles.textInputContent}
            outlineStyle={styles.textInputOutline}
            right={
              <TextInput.Icon
                icon="send"
                size={28}
                color={inputText.trim() ? '#4A90D9' : '#BDC3C7'}
                onPress={() => sendMessage(inputText)}
                disabled={!inputText.trim() || isProcessing}
              />
            }
            onSubmitEditing={() => sendMessage(inputText)}
            returnKeyType="send"
            editable={!isProcessing}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  keyboardView: {
    flex: 1,
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: 16,
    paddingBottom: 8,
  },
  messageWrapper: {
    flexDirection: 'row',
    marginBottom: 14,
    alignItems: 'flex-end',
    gap: 8,
  },
  userMessageWrapper: {
    justifyContent: 'flex-end',
  },
  assistantMessageWrapper: {
    justifyContent: 'flex-start',
  },
  assistantAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#4A90D9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  assistantAvatarIcon: {
    fontSize: 22,
  },
  messageBubble: {
    maxWidth: '78%',
    borderRadius: 18,
    padding: 14,
    paddingHorizontal: 16,
  },
  userBubble: {
    backgroundColor: '#4A90D9',
    borderBottomRightRadius: 4,
  },
  assistantBubble: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  typingBubble: {
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  messageText: {
    fontSize: 17,
    lineHeight: 25,
  },
  userMessageText: {
    color: '#FFFFFF',
  },
  assistantMessageText: {
    color: '#1A1A2E',
  },
  messageTime: {
    fontSize: 11,
    marginTop: 6,
  },
  userMessageTime: {
    color: 'rgba(255,255,255,0.65)',
    textAlign: 'right',
  },
  assistantMessageTime: {
    color: '#BDC3C7',
  },
  typingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  processingText: {
    fontSize: 15,
    color: '#7F8C8D',
  },
  micSection: {
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#ECF0F1',
  },
  micInstruction: {
    fontSize: 15,
    color: '#7F8C8D',
    marginBottom: 12,
    fontWeight: '500',
  },
  micButtonWrapper: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    width: 100,
    height: 100,
  },
  pulseRing: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#E74C3C',
    opacity: 0.3,
  },
  micButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#4A90D9',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#4A90D9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  micButtonRecording: {
    backgroundColor: '#E74C3C',
    shadowColor: '#E74C3C',
  },
  micButtonDisabled: {
    opacity: 0.5,
    backgroundColor: '#BDC3C7',
    shadowOpacity: 0,
    elevation: 0,
  },
  micIcon: {
    fontSize: 38,
  },
  inputRow: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    paddingTop: 8,
    backgroundColor: '#FFFFFF',
  },
  textInput: {
    backgroundColor: '#FFFFFF',
    fontSize: 18,
  },
  textInputContent: {
    fontSize: 17,
    paddingVertical: 6,
  },
  textInputOutline: {
    borderRadius: 24,
    borderWidth: 1.5,
  },
});
