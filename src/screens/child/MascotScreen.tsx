import { View, Text, StyleSheet } from 'react-native';

export function MascotScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Mascote</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EEF2FF',
  },
  text: {
    fontSize: 22,
    fontWeight: '600',
    color: '#1E1B4B',
  },
});