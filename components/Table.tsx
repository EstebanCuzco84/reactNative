import React from 'react';
import { View, Text, ScrollView, StyleSheet, Dimensions } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { useColorScheme } from '@/hooks/useColorScheme';
import { Colors } from '@/constants/Colors';

interface Column {
  key: string;
  title: string;
  width?: number;
  render?: (value: any, item: any) => React.ReactNode;
}

interface TableProps {
  data: any[];
  columns: Column[];
  loading?: boolean;
  emptyMessage?: string;
}

const { width } = Dimensions.get('window');
const isDesktop = width > 1024;

export function withTable<T extends {}>(WrappedComponent: React.ComponentType<T>) {
  return function TableHOC(props: T & { tableProps?: TableProps }) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];

    if (!isDesktop || !props.tableProps) {
      return <WrappedComponent {...props} />;
    }

    const { data, columns, loading, emptyMessage } = props.tableProps;

    return (
      <View style={styles.container}>
        <WrappedComponent {...props} />

        <View style={[styles.tableContainer, { backgroundColor: colorScheme === 'dark' ? '#333' : '#fff' }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={true}>
            <View>
              {/* Header */}
              <View style={[styles.headerRow, { borderBottomColor: colors.text + '30' }]}>
                {columns.map((column) => (
                  <View
                    key={column.key}
                    style={[
                      styles.headerCell,
                      {
                        width: column.width || 150,
                        backgroundColor: colorScheme === 'dark' ? '#444' : '#f8f9fa'
                      }
                    ]}
                  >
                    <ThemedText style={styles.headerText}>{column.title}</ThemedText>
                  </View>
                ))}
              </View>

              {/* Data Rows */}
              {loading ? (
                <View style={styles.centerContent}>
                  <ThemedText>Cargando...</ThemedText>
                </View>
              ) : data.length === 0 ? (
                <View style={styles.centerContent}>
                  <ThemedText style={styles.emptyText}>
                    {emptyMessage || 'No hay datos disponibles'}
                  </ThemedText>
                </View>
              ) : (
                <ScrollView style={styles.dataContainer}>
                  {data.map((item, index) => (
                    <View
                      key={index}
                      style={[
                        styles.dataRow,
                        {
                          backgroundColor: index % 2 === 0
                            ? (colorScheme === 'dark' ? '#2a2a2a' : '#fff')
                            : (colorScheme === 'dark' ? '#333' : '#f8f9fa'),
                          borderBottomColor: colors.text + '10'
                        }
                      ]}
                    >
                      {columns.map((column) => (
                        <View
                          key={column.key}
                          style={[styles.dataCell, { width: column.width || 150 }]}
                        >
                          {column.render ? (
                            column.render(item[column.key], item)
                          ) : (
                            <ThemedText style={styles.cellText}>
                              {String(item[column.key] || '')}
                            </ThemedText>
                          )}
                        </View>
                      ))}
                    </View>
                  ))}
                </ScrollView>
              )}
            </View>
          </ScrollView>
        </View>
      </View>
    );
  };
}

// Componente Table independiente para uso directo
export function Table({ data, columns, loading, emptyMessage }: TableProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  return (
    <View style={[styles.tableContainer, { backgroundColor: colorScheme === 'dark' ? '#333' : '#fff' }]}>
      <ScrollView horizontal showsHorizontalScrollIndicator={true}>
        <View>
          {/* Header */}
          <View style={[styles.headerRow, { borderBottomColor: colors.text + '30' }]}>
            {columns.map((column) => (
              <View
                key={column.key}
                style={[
                  styles.headerCell,
                  {
                    width: column.width || 150,
                    backgroundColor: colorScheme === 'dark' ? '#444' : '#f8f9fa'
                  }
                ]}
              >
                <ThemedText style={styles.headerText}>{column.title}</ThemedText>
              </View>
            ))}
          </View>

          {/* Data Rows */}
          {loading ? (
            <View style={styles.centerContent}>
              <ThemedText>Cargando...</ThemedText>
            </View>
          ) : data.length === 0 ? (
            <View style={styles.centerContent}>
              <ThemedText style={styles.emptyText}>
                {emptyMessage || 'No hay datos disponibles'}
              </ThemedText>
            </View>
          ) : (
            <ScrollView style={styles.dataContainer}>
              {data.map((item, index) => (
                <View
                  key={index}
                  style={[
                    styles.dataRow,
                    {
                      backgroundColor: index % 2 === 0
                        ? (colorScheme === 'dark' ? '#2a2a2a' : '#fff')
                        : (colorScheme === 'dark' ? '#333' : '#f8f9fa'),
                      borderBottomColor: colors.text + '10'
                    }
                  ]}
                >
                  {columns.map((column) => (
                    <View
                      key={column.key}
                      style={[styles.dataCell, { width: column.width || 150 }]}
                    >
                      {column.render ? (
                        column.render(item[column.key], item)
                      ) : (
                        <ThemedText style={styles.cellText}>
                          {String(item[column.key] || '')}
                        </ThemedText>
                      )}
                    </View>
                  ))}
                </View>
              ))}
            </ScrollView>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tableContainer: {
    flex: 1,
    margin: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  headerRow: {
    flexDirection: 'row',
    borderBottomWidth: 2,
  },
  headerCell: {
    padding: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderRightWidth: 1,
    borderRightColor: '#ddd',
  },
  headerText: {
    fontWeight: 'bold',
    fontSize: 14,
  },
  dataContainer: {
    maxHeight: 400,
  },
  dataRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  dataCell: {
    padding: 12,
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: '#eee',
  },
  cellText: {
    fontSize: 12,
  },
  centerContent: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontStyle: 'italic',
    opacity: 0.6,
  },
});
