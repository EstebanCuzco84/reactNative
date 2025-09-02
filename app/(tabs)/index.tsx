import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { Formik } from 'formik';
import * as yup from 'yup';
import { useMutation, useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { offlineStorage } from '@/lib/query-client';
import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import { useColorScheme } from '@/hooks/useColorScheme';
import { Colors } from '@/constants/Colors';

// Esquema de validación
const validationSchema = yup.object().shape({
  param1: yup.string().required('Campo 1 es requerido').trim().min(1, 'No puede estar vacío'),
  param2: yup.string().required('Campo 2 es requerido').trim().min(1, 'No puede estar vacío'),
  param3: yup.string().required('Campo 3 es requerido').trim().min(1, 'No puede estar vacío'),
  param4: yup.string().required('Campo 4 es requerido').trim().min(1, 'No puede estar vacío'),
  param5: yup.string().required('Campo 5 es requerido').trim().min(1, 'No puede estar vacío'),
});

interface ConcatenateRequest {
  param1: string;
  param2: string;
  param3: string;
  param4: string;
  param5: string;
}

const BACKEND_URL = 'http://localhost:8080'; // Cambiar por la URL de tu backend Quarkus

export default function ConcatenatorScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const [result, setResult] = useState<string>('');

  // Mutation para enviar datos al backend
  const concatenateMutation = useMutation({
    mutationFn: async (data: ConcatenateRequest) => {
      const response = await axios.post(`${BACKEND_URL}/api/v1/test`, data);
      return response.data;
    },
    onSuccess: (data) => {
      setResult(data.result || JSON.stringify(data));
      // Guardar resultado offline
      offlineStorage.setItem('last_concatenation', {
        data,
        timestamp: new Date().toISOString(),
      });
    },
    onError: async (error) => {
      console.error('Error:', error);
      // Intentar cargar desde cache offline
      const cachedData = await offlineStorage.getItem('last_concatenation');
      if (cachedData) {
        Alert.alert(
          'Sin conexión',
          `No se pudo conectar al servidor. Mostrando último resultado guardado del ${new Date(cachedData.timestamp).toLocaleDateString()}`,
          [{ text: 'OK', onPress: () => setResult(cachedData.data.result || JSON.stringify(cachedData.data)) }]
        );
      } else {
        Alert.alert('Error', 'No se pudo conectar al servidor y no hay datos offline disponibles.');
      }
    },
  });

  const handleSubmit = (values: ConcatenateRequest) => {
    concatenateMutation.mutate(values);
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <ThemedText style={styles.title}>Concatenador de Strings</ThemedText>

        <Formik
          initialValues={{
            param1: '',
            param2: '',
            param3: '',
            param4: '',
            param5: '',
          }}
          validationSchema={validationSchema}
          onSubmit={handleSubmit}
        >
          {({ handleChange, handleBlur, handleSubmit, values, errors, touched }) => (
            <View style={styles.form}>
              {[1, 2, 3, 4, 5].map((num) => {
                const fieldName = `param${num}` as keyof ConcatenateRequest;
                return (
                  <View key={num} style={styles.inputContainer}>
                    <Text style={[styles.label, { color: colors.text }]}>
                      Campo {num}:
                    </Text>
                    <TextInput
                      style={[
                        styles.input,
                        {
                          borderColor: colors.text,
                          color: colors.text,
                          backgroundColor: colorScheme === 'dark' ? '#333' : '#fff'
                        }
                      ]}
                      onChangeText={handleChange(fieldName)}
                      onBlur={handleBlur(fieldName)}
                      value={values[fieldName]}
                      placeholder={`Ingresa el valor ${num}`}
                      placeholderTextColor={colors.text + '80'}
                    />
                    {touched[fieldName] && errors[fieldName] && (
                      <Text style={styles.errorText}>{errors[fieldName]}</Text>
                    )}
                  </View>
                );
              })}

              <TouchableOpacity
                style={[styles.button, { backgroundColor: colors.tint }]}
                onPress={() => handleSubmit()}
                disabled={concatenateMutation.isPending}
              >
                {concatenateMutation.isPending ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.buttonText}>Concatenar</Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </Formik>

        {result ? (
          <View style={[styles.resultContainer, { backgroundColor: colorScheme === 'dark' ? '#333' : '#f0f0f0' }]}>
            <ThemedText style={styles.resultTitle}>Resultado:</ThemedText>
            <ThemedText style={styles.resultText}>{result}</ThemedText>
          </View>
        ) : null}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContainer: {
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 30,
  },
  form: {
    marginBottom: 20,
  },
  inputContainer: {
    marginBottom: 15,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 5,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  errorText: {
    color: 'red',
    fontSize: 12,
    marginTop: 5,
  },
  button: {
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  resultContainer: {
    padding: 15,
    borderRadius: 8,
    marginTop: 20,
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  resultText: {
    fontSize: 16,
  },
});
