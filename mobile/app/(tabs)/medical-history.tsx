import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  RefreshControl,
  ScrollView,
} from 'react-native';
import {
  Text,
  Card,
  Chip,
  ActivityIndicator,
  Portal,
  Modal,
  Button,
  Appbar,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { medicalHistoryApi } from '../../src/services/api';
import { useAuthStore } from '../../src/store/auth.store';
import { MedicalRecord } from '../../src/types';

export default function MedicalHistoryScreen() {
  const { patient } = useAuthStore();
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<MedicalRecord | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  const loadRecords = useCallback(async () => {
    if (!patient?.id) return;
    setIsLoading(true);
    setError('');
    try {
      const response = await medicalHistoryApi.getAll(patient.id);
      if (response.success) {
        // Sort by date descending
        const sorted = [...response.data].sort(
          (a, b) =>
            new Date(b.recordDate).getTime() - new Date(a.recordDate).getTime()
        );
        setRecords(sorted);
      } else {
        setError(response.message || 'Error al cargar el historial');
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Error al cargar el historial médico';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [patient?.id]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRecords();
    setRefreshing(false);
  };

  const handleTapRecord = (record: MedicalRecord) => {
    setSelectedRecord(record);
    setShowDetailModal(true);
  };

  const renderRecord = ({ item }: { item: MedicalRecord }) => (
    <Card
      style={styles.recordCard}
      onPress={() => handleTapRecord(item)}
      elevation={3}
    >
      <Card.Content>
        <View style={styles.recordHeader}>
          <View style={styles.dateContainer}>
            <Text style={styles.recordMonth}>
              {format(new Date(item.recordDate), 'MMM', { locale: es }).toUpperCase()}
            </Text>
            <Text style={styles.recordDay}>
              {format(new Date(item.recordDate), 'd')}
            </Text>
            <Text style={styles.recordYear}>
              {format(new Date(item.recordDate), 'yyyy')}
            </Text>
          </View>
          <View style={styles.recordBody}>
            <Text style={styles.diagnosisText}>{item.diagnosis}</Text>
            {item.treatment && (
              <Text style={styles.treatmentText} numberOfLines={2}>
                💊 {item.treatment}
              </Text>
            )}
            {item.notes && (
              <Text style={styles.notesPreview} numberOfLines={1}>
                📝 {item.notes}
              </Text>
            )}
          </View>
        </View>
        <View style={styles.recordFooter}>
          <Chip
            compact
            style={styles.chip}
            textStyle={styles.chipText}
          >
            Ver detalle →
          </Chip>
        </View>
      </Card.Content>
    </Card>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>📋</Text>
      <Text style={styles.emptyTitle}>Sin registros médicos</Text>
      <Text style={styles.emptySubtitle}>
        Su historial médico aparecerá aquí cuando su médico registre información.
      </Text>
    </View>
  );

  const renderError = () => (
    <View style={styles.errorState}>
      <Text style={styles.errorIcon}>⚠️</Text>
      <Text style={styles.errorTitle}>Error al cargar</Text>
      <Text style={styles.errorMessage}>{error}</Text>
      <Button
        mode="contained"
        onPress={loadRecords}
        buttonColor="#4A90D9"
        style={styles.retryButton}
        labelStyle={styles.retryButtonLabel}
      >
        Reintentar
      </Button>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Appbar.Header style={styles.appbar}>
        <Appbar.Content title="Mi Historial Médico" titleStyle={styles.appbarTitle} />
      </Appbar.Header>

      {/* Patient info banner */}
      {patient && (
        <View style={styles.patientBanner}>
          <Text style={styles.patientBannerText}>
            👤 {patient.firstName} {patient.lastName}
          </Text>
          {patient.bloodType && (
            <View style={styles.bloodTypeChip}>
              <Text style={styles.bloodTypeText}>🩸 {patient.bloodType}</Text>
            </View>
          )}
        </View>
      )}

      {isLoading && !refreshing ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4A90D9" />
          <Text style={styles.loadingText}>Cargando historial...</Text>
        </View>
      ) : error ? (
        renderError()
      ) : (
        <FlatList
          data={records}
          keyExtractor={(item) => item.id}
          renderItem={renderRecord}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={renderEmptyState}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#4A90D9']}
            />
          }
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Record Detail Modal */}
      <Portal>
        <Modal
          visible={showDetailModal}
          onDismiss={() => setShowDetailModal(false)}
          contentContainerStyle={styles.modalContainer}
        >
          {selectedRecord && (
            <ScrollView>
              <Text style={styles.modalTitle}>Registro Médico</Text>

              <View style={styles.modalDateBadge}>
                <Text style={styles.modalDateText}>
                  {format(
                    new Date(selectedRecord.recordDate),
                    "d 'de' MMMM 'de' yyyy",
                    { locale: es }
                  )}
                </Text>
              </View>

              <View style={styles.modalSection}>
                <Text style={styles.modalSectionLabel}>Diagnóstico</Text>
                <Text style={styles.modalSectionValue}>
                  {selectedRecord.diagnosis}
                </Text>
              </View>

              {selectedRecord.treatment && (
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionLabel}>Tratamiento</Text>
                  <Text style={styles.modalSectionValue}>
                    {selectedRecord.treatment}
                  </Text>
                </View>
              )}

              {selectedRecord.notes && (
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionLabel}>Notas del Médico</Text>
                  <Text style={styles.modalSectionValue}>
                    {selectedRecord.notes}
                  </Text>
                </View>
              )}

              <Button
                mode="contained"
                onPress={() => setShowDetailModal(false)}
                buttonColor="#4A90D9"
                style={styles.closeButton}
                labelStyle={styles.closeButtonLabel}
              >
                Cerrar
              </Button>
            </ScrollView>
          )}
        </Modal>
      </Portal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  appbar: {
    backgroundColor: '#FFFFFF',
    elevation: 0,
    borderBottomWidth: 1,
    borderBottomColor: '#ECF0F1',
  },
  appbarTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  patientBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#EBF5FB',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#D3E8F8',
  },
  patientBannerText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  bloodTypeChip: {
    backgroundColor: '#FDECEA',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  bloodTypeText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#E74C3C',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 16,
    color: '#7F8C8D',
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
    flexGrow: 1,
  },
  recordCard: {
    borderRadius: 16,
    marginBottom: 12,
    backgroundColor: '#FFFFFF',
  },
  recordHeader: {
    flexDirection: 'row',
    gap: 14,
  },
  dateContainer: {
    alignItems: 'center',
    backgroundColor: '#4A90D9',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    minWidth: 60,
  },
  recordMonth: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.8)',
    letterSpacing: 1,
  },
  recordDay: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 32,
  },
  recordYear: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
  },
  recordBody: {
    flex: 1,
    justifyContent: 'center',
  },
  diagnosisText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 4,
  },
  treatmentText: {
    fontSize: 14,
    color: '#555',
    marginBottom: 2,
  },
  notesPreview: {
    fontSize: 13,
    color: '#95A5A6',
  },
  recordFooter: {
    marginTop: 12,
    alignItems: 'flex-end',
  },
  chip: {
    backgroundColor: '#EBF5FB',
  },
  chipText: {
    fontSize: 13,
    color: '#4A90D9',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  emptyIcon: {
    fontSize: 64,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#7F8C8D',
    textAlign: 'center',
    paddingHorizontal: 32,
    lineHeight: 24,
  },
  errorState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    gap: 12,
    paddingHorizontal: 32,
  },
  errorIcon: {
    fontSize: 48,
  },
  errorTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#E74C3C',
  },
  errorMessage: {
    fontSize: 16,
    color: '#7F8C8D',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 8,
    borderRadius: 12,
  },
  retryButtonLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    margin: 20,
    borderRadius: 20,
    padding: 24,
    maxHeight: '85%',
  },
  modalTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#1A1A2E',
    marginBottom: 16,
  },
  modalDateBadge: {
    backgroundColor: '#EBF5FB',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginBottom: 20,
    alignSelf: 'flex-start',
  },
  modalDateText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#4A90D9',
    textTransform: 'capitalize',
  },
  modalSection: {
    marginBottom: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  modalSectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#95A5A6',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  modalSectionValue: {
    fontSize: 18,
    color: '#1A1A2E',
    lineHeight: 26,
  },
  closeButton: {
    borderRadius: 14,
    marginTop: 8,
  },
  closeButtonLabel: {
    fontSize: 18,
    fontWeight: '700',
    paddingVertical: 4,
  },
});
