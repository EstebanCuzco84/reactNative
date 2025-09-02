import { ApolloClient, InMemoryCache, createHttpLink } from '@apollo/client';
import { setContext } from '@apollo/client/link/context';

// Configuración simulada para AppSync - reemplazar con valores reales
const httpLink = createHttpLink({
  uri: 'https://your-appsync-endpoint.appsync-api.region.amazonaws.com/graphql',
});

const authLink = setContext((_, { headers }) => {
  // Agregar aquí la configuración de autenticación para AWS AppSync
  return {
    headers: {
      ...headers,
      // 'x-api-key': 'your-api-key', // Para API Key authentication
      // authorization: `Bearer ${token}`, // Para Cognito User Pools
    }
  }
});

export const apolloClient = new ApolloClient({
  link: authLink.concat(httpLink),
  cache: new InMemoryCache(),
  defaultOptions: {
    watchQuery: {
      errorPolicy: 'all',
    },
    query: {
      errorPolicy: 'all',
    },
  },
});
