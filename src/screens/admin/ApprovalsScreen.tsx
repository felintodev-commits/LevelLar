import React from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApprovals } from '../../hooks/useApprovals';
import { ApprovalCard } from '../../components/common/ApprovalCard';

export function ApprovalsScreen() {
  const insets = useSafeAreaInsets();
  const { tasks, isLoading, error, approveTask, rejectTask, refetch } = useApprovals();

 // Localize o bloco de erro/vazio e substitua por este mais "limpo":
  if (isLoading || error || tasks.length === 0) {
    return (
      <View style={[styles.centered, { paddingTop: insets.top }]}>
        <StatusBar barStyle="dark-content" />
        {isLoading ? (
          <>
            <ActivityIndicator size="large" color="#4F46E5" />
            <Text style={styles.loadingText}>{"Buscando aprovações..."}</Text>
          </>
        ) : error ? (
          <>
            <Ionicons name="cloud-offline-outline" size={56} color="#EF4444" />
            <Text style={styles.errorTitle}>{"Algo deu errado"}</Text>
            <Text style={styles.errorSub}>{error}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={refetch}>
              <Text style={styles.retryText}>{"Tentar novamente"}</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Ionicons name="checkmark-done-circle-outline" size={72} color="#10B981" />
            <Text style={styles.emptyTitle}>{"Tudo em dia!"}</Text>
            <Text style={styles.emptySub}>
              {"Nenhuma tarefa aguardando aprovação.\nSeus filhos estão arrasando! 🎉"}
            </Text>
          </>
        )}
      </View>
    );
  }

  // ── Tela Principal ──────────────────────────────────────────
  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" />
      
      {/* HEADER: 
          Usamos insets.top aqui para o fundo branco do header 
          preencher até o topo da tela (atrás da barra de status).
      */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Text style={styles.headerTitle}>Aprovações</Text>
        <View style={styles.countBadge}>
          <Text style={styles.countText}>{tasks.length}</Text>
        </View>
      </View>

      <FlatList
        data={tasks}
        keyExtractor={(item) => item.id}
        /* LISTA:
           paddingBottom ajustado para o último card subir acima do menu 
           sem deixar um vácuo excessivo.
        */
        contentContainerStyle={[
          styles.list, 
          { paddingBottom: insets.bottom + 65 }
        ]}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <ApprovalCard
            task={item}
            onApprove={approveTask}
            onReject={rejectTask}
          />
        )}
        ItemSeparatorComponent={() => <View style={{ height: 16 }} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { 
    flex: 1, 
    backgroundColor: '#F3F4F6' 
  },
  centered: { 
    flex: 1, 
    alignItems: 'center', 
    justifyContent: 'center', 
    backgroundColor: '#F3F4F6', 
    padding: 32 
  },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingHorizontal: 20, 
    paddingBottom: 15, 
    gap: 10, 
    backgroundColor: '#fff', 
    borderBottomWidth: 1, 
    borderBottomColor: '#E5E7EB',
    // Sombra para dar profundidade sobre os cards
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  headerTitle: { 
    fontSize: 22, 
    fontWeight: '700', 
    color: '#1E1B4B' 
  },
  countBadge: { 
    backgroundColor: '#4F46E5', 
    borderRadius: 99, 
    width: 26, 
    height: 26, 
    alignItems: 'center', 
    justifyContent: 'center' 
  },
  countText: { 
    fontSize: 12, 
    fontWeight: '700', 
    color: '#fff' 
  },
  list: { 
    padding: 16 
  },
  loadingText: { 
    marginTop: 14, 
    fontSize: 14, 
    color: '#6B7280' 
  },
  errorTitle: { 
    fontSize: 18, 
    fontWeight: '700', 
    color: '#1E1B4B', 
    marginTop: 16 
  },
  errorSub: { 
    fontSize: 13, 
    color: '#6B7280', 
    textAlign: 'center', 
    marginTop: 6 
  },
  retryBtn: { 
    marginTop: 20, 
    backgroundColor: '#4F46E5', 
    paddingHorizontal: 24, 
    paddingVertical: 12, 
    borderRadius: 10 
  },
  retryText: { 
    color: '#fff', 
    fontWeight: '600', 
    fontSize: 14 
  },
  emptyTitle: { 
    fontSize: 20, 
    fontWeight: '700', 
    color: '#1E1B4B', 
    marginTop: 16 
  },
  emptySub: { 
    fontSize: 13, 
    color: '#6B7280', 
    textAlign: 'center', 
    marginTop: 8, 
    lineHeight: 20 
  },
});