import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  TextInput,
  Platform,
} from 'react-native';
import { Calendar } from 'react-native-calendars';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import { useColorScheme } from '@/hooks/useColorScheme';
import { Colors } from '@/constants/Colors';
import { offlineStorage } from '@/lib/query-client';

interface ScheduledTask {
  id: string;
  name: string;
  interval: number; // en minutos
  isActive: boolean;
  lastExecution?: string;
  nextExecution?: string;
}

interface TaskExecution {
  timestamp: string;
  success: boolean;
  data?: any;
  error?: string;
}

const BACKEND_URL = 'http://localhost:8080'; // Cambiar por la URL de tu backend Quarkus

export default function SchedulerScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  const [selectedDate, setSelectedDate] = useState<string>('');
  const [tasks, setTasks] = useState<ScheduledTask[]>([]);
  const [newTaskName, setNewTaskName] = useState('');
  const [newTaskInterval, setNewTaskInterval] = useState('5');
  const [executions, setExecutions] = useState<TaskExecution[]>([]);

  // Referencias para los intervalos
  const intervalsRef = useRef<{ [key: string]: NodeJS.Timeout }>({});

  useEffect(() => {
    loadTasks();
    loadExecutions();

    // Cleanup intervals on unmount
    return () => {
      Object.values(intervalsRef.current).forEach(clearInterval);
    };
  }, []);

  const loadTasks = async () => {
    try {
      const savedTasks = await offlineStorage.getItem('scheduled_tasks');
      if (savedTasks) {
        setTasks(savedTasks);
        // Reactivar tareas activas
        savedTasks.forEach((task: ScheduledTask) => {
          if (task.isActive) {
            startTask(task);
          }
        });
      }
    } catch (error) {
      console.error('Error loading tasks:', error);
    }
  };

  const loadExecutions = async () => {
    try {
      const savedExecutions = await offlineStorage.getItem('task_executions');
      if (savedExecutions) {
        setExecutions(savedExecutions);
      }
    } catch (error) {
      console.error('Error loading executions:', error);
    }
  };

  const saveTasks = async (newTasks: ScheduledTask[]) => {
    try {
      await offlineStorage.setItem('scheduled_tasks', newTasks);
      setTasks(newTasks);
    } catch (error) {
      console.error('Error saving tasks:', error);
    }
  };

  const saveExecution = async (execution: TaskExecution) => {
    try {
      const newExecutions = [execution, ...executions].slice(0, 50); // Mantener solo las últimas 50
      await offlineStorage.setItem('task_executions', newExecutions);
      setExecutions(newExecutions);
    } catch (error) {
      console.error('Error saving execution:', error);
    }
  };

  const executeTask = async (task: ScheduledTask) => {
    const execution: TaskExecution = {
      timestamp: new Date().toISOString(),
      success: false,
    };

    try {
      // Llamar al endpoint del backend (simulado aquí con PokeAPI)
      const response = await axios.get('https://pokeapi.co/api/v2/move?limit=5');

      execution.success = true;
      execution.data = response.data;

      console.log(`Task "${task.name}" executed successfully at ${new Date().toLocaleTimeString()}`);

      // Actualizar última ejecución
      const updatedTasks = tasks.map(t =>
        t.id === task.id
          ? {
              ...t,
              lastExecution: execution.timestamp,
              nextExecution: new Date(Date.now() + task.interval * 60000).toISOString()
            }
          : t
      );
      saveTasks(updatedTasks);

    } catch (error) {
      execution.success = false;
      execution.error = error instanceof Error ? error.message : 'Unknown error';
      console.error(`Task "${task.name}" failed:`, error);
    }

    await saveExecution(execution);
  };

  const startTask = (task: ScheduledTask) => {
    if (intervalsRef.current[task.id]) {
      clearInterval(intervalsRef.current[task.id]);
    }

    intervalsRef.current[task.id] = setInterval(() => {
      executeTask(task);
    }, task.interval * 60000); // Convertir minutos a milisegundos

    // Ejecutar inmediatamente la primera vez
    executeTask(task);
  };

  const stopTask = (taskId: string) => {
    if (intervalsRef.current[taskId]) {
      clearInterval(intervalsRef.current[taskId]);
      delete intervalsRef.current[taskId];
    }
  };

  const addTask = () => {
    if (!newTaskName.trim()) {
      Alert.alert('Error', 'Por favor ingresa un nombre para la tarea');
      return;
    }

    const interval = parseInt(newTaskInterval);
    if (isNaN(interval) || interval < 1) {
      Alert.alert('Error', 'Por favor ingresa un intervalo válido (mínimo 1 minuto)');
      return;
    }

    const newTask: ScheduledTask = {
      id: Date.now().toString(),
      name: newTaskName.trim(),
      interval,
      isActive: false,
      nextExecution: new Date(Date.now() + interval * 60000).toISOString(),
    };

    const updatedTasks = [...tasks, newTask];
    saveTasks(updatedTasks);
    setNewTaskName('');
    setNewTaskInterval('5');
  };

  const toggleTask = (taskId: string) => {
    const updatedTasks = tasks.map(task => {
      if (task.id === taskId) {
        const updatedTask = { ...task, isActive: !task.isActive };

        if (updatedTask.isActive) {
          startTask(updatedTask);
        } else {
          stopTask(taskId);
        }

        return updatedTask;
      }
      return task;
    });

    saveTasks(updatedTasks);
  };

  const deleteTask = (taskId: string) => {
    Alert.alert(
      'Confirmar eliminación',
      '¿Estás seguro de que quieres eliminar esta tarea?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => {
            stopTask(taskId);
            const updatedTasks = tasks.filter(task => task.id !== taskId);
            saveTasks(updatedTasks);
          },
        },
      ]
    );
  };

  const markedDates = executions.reduce((acc, execution) => {
    const date = execution.timestamp.split('T')[0];
    acc[date] = {
      marked: true,
      dotColor: execution.success ? '#4CAF50' : '#F44336',
    };
    return acc;
  }, {} as any);

  return (
    <ThemedView style={styles.container}>
      <ScrollView>
        <ThemedText style={styles.title}>Tareas Programadas</ThemedText>

        {/* Formulario para nueva tarea */}
        <View style={[styles.section, { backgroundColor: colorScheme === 'dark' ? '#333' : '#f8f9fa' }]}>
          <ThemedText style={styles.sectionTitle}>Nueva Tarea</ThemedText>

          <TextInput
            style={[
              styles.input,
              {
                borderColor: colors.text + '30',
                color: colors.text,
                backgroundColor: colorScheme === 'dark' ? '#444' : '#fff'
              }
            ]}
            placeholder="Nombre de la tarea"
            placeholderTextColor={colors.text + '70'}
            value={newTaskName}
            onChangeText={setNewTaskName}
          />

          <View style={styles.intervalContainer}>
            <ThemedText style={styles.intervalLabel}>Intervalo (minutos):</ThemedText>
            <TextInput
              style={[
                styles.intervalInput,
                {
                  borderColor: colors.text + '30',
                  color: colors.text,
                  backgroundColor: colorScheme === 'dark' ? '#444' : '#fff'
                }
              ]}
              placeholder="5"
              placeholderTextColor={colors.text + '70'}
              value={newTaskInterval}
              onChangeText={setNewTaskInterval}
              keyboardType="numeric"
            />
          </View>

          <TouchableOpacity
            style={[styles.addButton, { backgroundColor: colors.tint }]}
            onPress={addTask}
          >
            <Text style={styles.addButtonText}>Agregar Tarea</Text>
          </TouchableOpacity>
        </View>

        {/* Lista de tareas */}
        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Tareas Activas</ThemedText>

          {tasks.length === 0 ? (
            <ThemedText style={styles.emptyText}>No hay tareas programadas</ThemedText>
          ) : (
            tasks.map(task => (
              <View
                key={task.id}
                style={[
                  styles.taskItem,
                  {
                    backgroundColor: colorScheme === 'dark' ? '#333' : '#f8f9fa',
                    borderColor: colors.text + '20'
                  }
                ]}
              >
                <View style={styles.taskHeader}>
                  <ThemedText style={styles.taskName}>{task.name}</ThemedText>
                  <Switch
                    value={task.isActive}
                    onValueChange={() => toggleTask(task.id)}
                    trackColor={{ false: '#767577', true: colors.tint + '50' }}
                    thumbColor={task.isActive ? colors.tint : '#f4f3f4'}
                  />
                </View>

                <View style={styles.taskDetails}>
                  <ThemedText style={styles.taskDetail}>
                    Intervalo: {task.interval} min
                  </ThemedText>
                  {task.lastExecution && (
                    <ThemedText style={styles.taskDetail}>
                      Última ejecución: {new Date(task.lastExecution).toLocaleString()}
                    </ThemedText>
                  )}
                  {task.nextExecution && task.isActive && (
                    <ThemedText style={styles.taskDetail}>
                      Próxima ejecución: {new Date(task.nextExecution).toLocaleString()}
                    </ThemedText>
                  )}
                </View>

                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => deleteTask(task.id)}
                >
                  <Text style={styles.deleteButtonText}>Eliminar</Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>

        {/* Calendario de ejecuciones */}
        <View style={styles.section}>
          <ThemedText style={styles.sectionTitle}>Historial de Ejecuciones</ThemedText>

          <Calendar
            onDayPress={(day) => setSelectedDate(day.dateString)}
            markedDates={{
              ...markedDates,
              [selectedDate]: {
                selected: true,
                selectedColor: colors.tint,
                ...markedDates[selectedDate],
              },
            }}
            theme={{
              backgroundColor: colorScheme === 'dark' ? '#333' : '#ffffff',
              calendarBackground: colorScheme === 'dark' ? '#333' : '#ffffff',
              textSectionTitleColor: colors.text,
              dayTextColor: colors.text,
              todayTextColor: colors.tint,
              selectedDayTextColor: '#ffffff',
              monthTextColor: colors.text,
              arrowColor: colors.tint,
            }}
          />

          {selectedDate && (
            <View style={styles.executionDetails}>
              <ThemedText style={styles.executionTitle}>
                Ejecuciones del {new Date(selectedDate).toLocaleDateString()}
              </ThemedText>
              {executions
                .filter(exec => exec.timestamp.startsWith(selectedDate))
                .map((execution, index) => (
                  <View
                    key={index}
                    style={[
                      styles.executionItem,
                      {
                        backgroundColor: execution.success
                          ? (colorScheme === 'dark' ? '#1B5E20' : '#E8F5E8')
                          : (colorScheme === 'dark' ? '#B71C1C' : '#FFEBEE')
                      }
                    ]}
                  >
                    <Text style={[styles.executionTime, { color: colors.text }]}>
                      {new Date(execution.timestamp).toLocaleTimeString()}
                    </Text>
                    <Text style={[styles.executionStatus, { color: colors.text }]}>
                      {execution.success ? '✅ Exitoso' : '❌ Falló'}
                    </Text>
                    {execution.error && (
                      <Text style={[styles.executionError, { color: colors.text }]}>
                        Error: {execution.error}
                      </Text>
                    )}
                  </View>
                ))}
            </View>
          )}
        </View>
      </ScrollView>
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
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 10,
  },
  intervalContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  intervalLabel: {
    fontSize: 16,
    marginRight: 10,
    flex: 1,
  },
  intervalInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    width: 80,
  },
  addButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyText: {
    textAlign: 'center',
    fontStyle: 'italic',
    opacity: 0.6,
  },
  taskItem: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 15,
    marginBottom: 10,
  },
  taskHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  taskName: {
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
  },
  taskDetails: {
    marginBottom: 10,
  },
  taskDetail: {
    fontSize: 14,
    opacity: 0.8,
    marginBottom: 2,
  },
  deleteButton: {
    alignSelf: 'flex-end',
    paddingHorizontal: 15,
    paddingVertical: 5,
    backgroundColor: '#F44336',
    borderRadius: 5,
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  executionDetails: {
    marginTop: 15,
  },
  executionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  executionItem: {
    padding: 10,
    borderRadius: 5,
    marginBottom: 5,
  },
  executionTime: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  executionStatus: {
    fontSize: 12,
  },
  executionError: {
    fontSize: 12,
    fontStyle: 'italic',
  },
});
