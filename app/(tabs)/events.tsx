import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  ScrollView,
  StyleSheet,
  Modal,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import { useMutation, useSubscription, useQuery } from '@apollo/client';
import { gql } from '@apollo/client';
import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import { useColorScheme } from '@/hooks/useColorScheme';
import { Colors } from '@/constants/Colors';
import { offlineStorage } from '@/lib/query-client';

// GraphQL Queries y Mutations (simuladas - reemplazar con tu esquema real)
const CREATE_EVENT_MUTATION = gql`
  mutation CreateEvent($input: CreateEventInput!) {
    createEvent(input: $input) {
      id
      title
      description
      data
      timestamp
      status
    }
  }
`;

const GET_EVENTS_QUERY = gql`
  query ListEvents {
    listEvents {
      items {
        id
        title
        description
        data
        timestamp
        status
      }
    }
  }
`;

const SUBSCRIBE_TO_EVENTS = gql`
  subscription OnEventCreated {
    onEventCreated {
      id
      title
      description
      data
      timestamp
      status
    }
  }
`;

interface EventData {
  id: string;
  title: string;
  description: string;
  data: any;
  timestamp: string;
  status: 'PENDING' | 'PUBLISHED' | 'FAILED';
}

interface CreateEventInput {
  title: string;
  description: string;
  data: string;
}

export default function EventsScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  const [events, setEvents] = useState<EventData[]>([]);
  const [selectedData, setSelectedData] = useState<any>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [confirmationModal, setConfirmationModal] = useState(false);
  const [lastPublishedEvent, setLastPublishedEvent] = useState<EventData | null>(null);

  // Query para obtener eventos existentes
  const { data: eventsData, loading: eventsLoading, refetch } = useQuery(GET_EVENTS_QUERY, {
    onCompleted: (data) => {
      setEvents(data.listEvents.items);
    },
    onError: async (error) => {
      console.error('Error fetching events:', error);
      // Cargar eventos desde cache offline
      const cachedEvents = await offlineStorage.getItem('graphql_events');
      if (cachedEvents) {
        setEvents(cachedEvents);
        Alert.alert('Sin conexión', 'Mostrando eventos guardados offline');
      }
    }
  });

  // Mutation para crear eventos
  const [createEvent, { loading: creating }] = useMutation(CREATE_EVENT_MUTATION, {
    onCompleted: (data) => {
      const newEvent = data.createEvent;
      setLastPublishedEvent(newEvent);
      setConfirmationModal(true);

      // Actualizar lista local
      const updatedEvents = [newEvent, ...events];
      setEvents(updatedEvents);

      // Guardar en cache offline
      offlineStorage.setItem('graphql_events', updatedEvents);

      // Refetch para sincronizar
      refetch();
    },
    onError: (error) => {
      console.error('Error creating event:', error);
      Alert.alert('Error', `No se pudo publicar el evento: ${error.message}`);
    }
  });

  // Subscription para eventos en tiempo real
  const { data: subscriptionData } = useSubscription(SUBSCRIBE_TO_EVENTS, {
    onSubscriptionData: ({ subscriptionData }) => {
      if (subscriptionData.data) {
        const newEvent = subscriptionData.data.onEventCreated;
        setEvents(prevEvents => {
          const exists = prevEvents.find(e => e.id === newEvent.id);
          if (!exists) {
            return [newEvent, ...prevEvents];
          }
          return prevEvents;
        });

        // Mostrar notificación de evento en tiempo real
        Alert.alert(
          'Nuevo Evento Recibido',
          `${newEvent.title} - ${newEvent.description}`,
          [{ text: 'OK' }]
        );
      }
    }
  });

  // Cargar datos de ejemplo (movimientos Pokemon) para seleccionar
  const [sampleData, setSampleData] = useState<any[]>([]);

  useEffect(() => {
    loadSampleData();
    loadCachedEvents();
  }, []);

  const loadSampleData = async () => {
    try {
      // Cargar algunos datos de ejemplo de la API Pokemon
      const cachedMoves = await offlineStorage.getItem('pokemon-moves-0');
      if (cachedMoves) {
        setSampleData(cachedMoves.data.slice(0, 10)); // Tomar solo los primeros 10
      }
    } catch (error) {
      console.error('Error loading sample data:', error);
    }
  };

  const loadCachedEvents = async () => {
    try {
      const cachedEvents = await offlineStorage.getItem('graphql_events');
      if (cachedEvents) {
        setEvents(cachedEvents);
      }
    } catch (error) {
      console.error('Error loading cached events:', error);
    }
  };

  const handleSelectData = (data: any) => {
    setSelectedData(data);
    setModalVisible(false);
  };

  const handlePublishEvent = () => {
    if (!selectedData) {
      Alert.alert('Error', 'Por favor selecciona datos para publicar');
      return;
    }

    const eventInput: CreateEventInput = {
      title: `Movimiento: ${selectedData.name}`,
      description: `Publicando datos del movimiento ${selectedData.name} (${selectedData.type?.name})`,
      data: JSON.stringify(selectedData)
    };

    createEvent({ variables: { input: eventInput } });
  };

  const renderSampleDataItem = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={[
        styles.dataItem,
        {
          backgroundColor: colorScheme === 'dark' ? '#444' : '#f8f9fa',
          borderColor: colors.text + '20'
        }
      ]}
      onPress={() => handleSelectData(item)}
    >
      <ThemedText style={styles.dataItemTitle}>{item.name}</ThemedText>
      <ThemedText style={styles.dataItemSubtitle}>
        Tipo: {item.type?.name || 'N/A'} | Poder: {item.power || 'N/A'}
      </ThemedText>
    </TouchableOpacity>
  );

  const renderEventItem = ({ item }: { item: EventData }) => (
    <View
      style={[
        styles.eventItem,
        {
          backgroundColor: colorScheme === 'dark' ? '#333' : '#f8f9fa',
          borderColor: getStatusColor(item.status) + '50',
          borderLeftWidth: 4,
          borderLeftColor: getStatusColor(item.status),
        }
      ]}
    >
      <View style={styles.eventHeader}>
        <ThemedText style={styles.eventTitle}>{item.title}</ThemedText>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{item.status}</Text>
        </View>
      </View>

      <ThemedText style={styles.eventDescription}>{item.description}</ThemedText>

      <ThemedText style={styles.eventTimestamp}>
        {new Date(item.timestamp).toLocaleString()}
      </ThemedText>
    </View>
  );

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'PUBLISHED': return '#4CAF50';
      case 'PENDING': return '#FF9800';
      case 'FAILED': return '#F44336';
      default: return '#9E9E9E';
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView>
        <ThemedText style={styles.title}>Publicar Eventos GraphQL</ThemedText>

        {/* Sección de publicación */}
        <View style={[styles.section, { backgroundColor: colorScheme === 'dark' ? '#333' : '#f8f9fa' }]}>
          <ThemedText style={styles.sectionTitle}>Publicar Nuevo Evento</ThemedText>

          <TouchableOpacity
            style={[styles.selectButton, { backgroundColor: colors.tint }]}
            onPress={() => setModalVisible(true)}
          >
            <Text style={styles.selectButtonText}>
              {selectedData ? `Seleccionado: ${selectedData.name}` : 'Seleccionar Datos'}
            </Text>
          </TouchableOpacity>

          {selectedData && (
            <View style={[styles.selectedDataPreview, { backgroundColor: colorScheme === 'dark' ? '#444' : '#fff' }]}>
              <ThemedText style={styles.previewTitle}>Vista Previa:</ThemedText>
              <ThemedText style={styles.previewText}>
                {JSON.stringify(selectedData, null, 2)}
              </ThemedText>
            </View>
          )}

          <TouchableOpacity
            style={[
              styles.publishButton,
              {
                backgroundColor: selectedData ? colors.tint : colors.text + '30',
              }
            ]}
            onPress={handlePublishEvent}
            disabled={!selectedData || creating}
          >
            {creating ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.publishButtonText}>
                Publicar Evento GraphQL
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Lista de eventos */}
        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Eventos Publicados</ThemedText>

          {eventsLoading && events.length === 0 ? (
            <View style={styles.centerContent}>
              <ActivityIndicator size="large" color={colors.tint} />
              <ThemedText style={styles.loadingText}>Cargando eventos...</ThemedText>
            </View>
          ) : events.length === 0 ? (
            <ThemedText style={styles.emptyText}>No hay eventos publicados</ThemedText>
          ) : (
            <FlatList
              data={events}
              renderItem={renderEventItem}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              contentContainerStyle={styles.eventsList}
            />
          )}
        </View>
      </ScrollView>

      {/* Modal para seleccionar datos */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colorScheme === 'dark' ? '#222' : '#fff' }]}>
            <ThemedText style={styles.modalTitle}>Seleccionar Datos</ThemedText>

            <FlatList
              data={sampleData}
              renderItem={renderSampleDataItem}
              keyExtractor={(item) => item.id?.toString() || item.name}
              style={styles.dataList}
            />

            <TouchableOpacity
              style={[styles.cancelButton, { backgroundColor: colors.text + '30' }]}
              onPress={() => setModalVisible(false)}
            >
              <Text style={[styles.cancelButtonText, { color: colors.text }]}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal de confirmación */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={confirmationModal}
        onRequestClose={() => setConfirmationModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.confirmationContent, { backgroundColor: colorScheme === 'dark' ? '#222' : '#fff' }]}>
            <Text style={styles.confirmationIcon}>✅</Text>
            <ThemedText style={styles.confirmationTitle}>¡Evento Publicado!</ThemedText>

            {lastPublishedEvent && (
              <View style={styles.confirmationDetails}>
                <ThemedText style={styles.confirmationText}>
                  Título: {lastPublishedEvent.title}
                </ThemedText>
                <ThemedText style={styles.confirmationText}>
                  Estado: {lastPublishedEvent.status}
                </ThemedText>
                <ThemedText style={styles.confirmationText}>
                  Tiempo: {new Date(lastPublishedEvent.timestamp).toLocaleString()}
                </ThemedText>
              </View>
            )}

            <TouchableOpacity
              style={[styles.okButton, { backgroundColor: colors.tint }]}
              onPress={() => setConfirmationModal(false)}
            >
              <Text style={styles.okButtonText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    margin: 20,
  },
  section: {
    margin: 15,
    padding: 15,
    borderRadius: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  selectButton: {
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 15,
  },
  selectButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  selectedDataPreview: {
    padding: 10,
    borderRadius: 8,
    marginBottom: 15,
    maxHeight: 200,
  },
  previewTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  previewText: {
    fontSize: 12,
    fontFamily: 'monospace',
  },
  publishButton: {
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  publishButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  centerContent: {
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
  emptyText: {
    textAlign: 'center',
    fontStyle: 'italic',
    opacity: 0.6,
    padding: 20,
  },
  eventsList: {
    paddingBottom: 10,
  },
  eventItem: {
    padding: 15,
    marginBottom: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  eventDescription: {
    fontSize: 14,
    marginBottom: 10,
    opacity: 0.8,
  },
  eventTimestamp: {
    fontSize: 12,
    opacity: 0.6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxHeight: '80%',
    borderRadius: 10,
    padding: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
  },
  dataList: {
    maxHeight: 400,
  },
  dataItem: {
    padding: 15,
    marginBottom: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  dataItemTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    textTransform: 'capitalize',
  },
  dataItemSubtitle: {
    fontSize: 14,
    opacity: 0.7,
    marginTop: 5,
  },
  cancelButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 15,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  confirmationContent: {
    width: '80%',
    borderRadius: 10,
    padding: 30,
    alignItems: 'center',
  },
  confirmationIcon: {
    fontSize: 50,
    marginBottom: 15,
  },
  confirmationTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
  },
  confirmationDetails: {
    width: '100%',
    marginBottom: 20,
  },
  confirmationText: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 5,
  },
  okButton: {
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 8,
  },
  okButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
