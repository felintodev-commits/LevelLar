import React, { useState } from 'react';
import {
  View, TextInput, TouchableOpacity, Text, StyleSheet,
  Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
  StatusBar, ScrollView
} from 'react-native';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../../services/firebaseConfig';
import { Ionicons } from '@expo/vector-icons';

// ─── Paleta ──────────────────────────────────────────────────
const C = {
  indigo:      '#4338CA',
  indigoDark:  '#312E81',
  indigoLight: '#EEF2FF',
  white:       '#FFFFFF',
  bg:          '#F8F9FF',
  text:        '#1E1B4B',
  textMid:     '#4B5563',
  textSoft:    '#9CA3AF',
  border:      '#E5E7EB',
  borderFocus: '#6366F1',
  error:       '#EF4444',
  errorLight:  '#FEF2F2',
  success:     '#10B981',
};

const isValidEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const isStrongPwd  = (v: string) => v.length >= 6;

// ─── Campo de input ───────────────────────────────────────────
type FieldProps = {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  error?: string;
  secure?: boolean;
  keyboardType?: any;
  icon: keyof typeof Ionicons.glyphMap;
};

function Field({ label, value, onChangeText, error, secure, keyboardType, icon }: FieldProps) {
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);

  return (
    <View style={fieldStyles.wrap}>
      <View style={[
        fieldStyles.box,
        focused && fieldStyles.boxFocused,
        !!error && fieldStyles.boxError,
      ]}>
        <Ionicons name={icon} size={18} color={focused ? C.indigoDark : C.textSoft} style={fieldStyles.icon} />
        <TextInput
          style={fieldStyles.input}
          placeholder={label}
          placeholderTextColor={C.textSoft}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={!!secure && !visible}
          keyboardType={keyboardType}
          autoCapitalize="none"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
        {!!secure && (
          <TouchableOpacity onPress={() => setVisible(v => !v)} style={fieldStyles.eye}>
            <Ionicons name={visible ? 'eye-outline' : 'eye-off-outline'} size={20} color={C.textSoft} />
          </TouchableOpacity>
        )}
      </View>
      {!!error && (
        <View style={fieldStyles.errorRow}>
          <Ionicons name="alert-circle-outline" size={13} color={C.error} />
          <Text style={fieldStyles.errorText}>{error}</Text>
        </View>
      )}
    </View>
  );
}

const fieldStyles = StyleSheet.create({
  wrap:       { marginBottom: 14 },
  box: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.bg, borderRadius: 14,
    borderWidth: 1.5, borderColor: C.border,
    paddingHorizontal: 14, height: 54,
  },
  boxFocused: { borderColor: C.borderFocus, backgroundColor: C.white },
  boxError:   { borderColor: C.error, backgroundColor: C.errorLight },
  icon:       { marginRight: 10 },
  input:      { flex: 1, fontSize: 15, color: C.text, paddingVertical: 0 },
  eye:        { padding: 4 },
  errorRow:   { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 5, marginLeft: 4 },
  errorText:  { fontSize: 12, color: C.error, flex: 1 },
});

// ─── Formulário de Login ──────────────────────────────────────
function LoginForm({ onGoRegister }: { onGoRegister: () => void }) {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const [errors, setErrors]     = useState<{ email?: string; password?: string }>({});

  const validate = () => {
    const e: typeof errors = {};
    if (!email.trim())             e.email    = 'Informe seu e-mail.';
    else if (!isValidEmail(email)) e.email    = 'E-mail inválido.';
    if (!password)                 e.password = 'Informe sua senha.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleLogin = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err: any) {
      const code = err?.code ?? '';
      if (['auth/user-not-found', 'auth/wrong-password', 'auth/invalid-credential'].includes(code)) {
        setErrors({ email: 'E-mail ou senha incorretos.' });
      } else {
        Alert.alert('Erro', 'Não foi possível entrar. Tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.formCard}>
      <View style={styles.loginHeader}>
        <View style={styles.logoCircle}>
          <Text style={styles.logoText}>LL</Text>
        </View>
        <Text style={styles.loginTitle}>Bem-vindo de volta</Text>
        <Text style={styles.loginSub}>Entre na sua conta para continuar</Text>
      </View>

      <View style={styles.formBody}>
        <Field label="E-mail" value={email}
          onChangeText={t => { setEmail(t); setErrors(e => ({ ...e, email: undefined })); }}
          error={errors.email} keyboardType="email-address" icon="mail-outline" />

        <Field label="Senha" value={password}
          onChangeText={t => { setPassword(t); setErrors(e => ({ ...e, password: undefined })); }}
          error={errors.password} secure icon="lock-closed-outline" />

        <TouchableOpacity style={[styles.primaryBtn, loading && styles.btnDisabled]}
          onPress={handleLogin} disabled={loading} activeOpacity={0.88}>
          {loading ? <ActivityIndicator color={C.white} /> : <Text style={styles.btnText}>Entrar</Text>}
        </TouchableOpacity>

        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Não tem uma conta?</Text>
          <TouchableOpacity onPress={onGoRegister}>
            <Text style={styles.switchLink}> Cadastre-se</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>ou</Text>
          <View style={styles.dividerLine} />
        </View>

        <TouchableOpacity style={styles.googleBtn} disabled activeOpacity={1}>
          <Ionicons name="logo-google" size={18} color={C.textSoft} />
          <Text style={styles.googleBtnText}>Entrar com Google</Text>
          <View style={styles.comingSoonBadge}>
            <Text style={styles.comingSoonText}>Em breve</Text>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ─── Formulário de Cadastro ───────────────────────────────────
function RegisterForm({ onGoLogin }: { onGoLogin: () => void }) {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm]   = useState('');
  const [loading, setLoading]   = useState(false);
  const [errors, setErrors]     = useState<{ email?: string; password?: string; confirm?: string }>({});

  const validate = () => {
    const e: typeof errors = {};
    if (!email.trim())               e.email    = 'Informe seu e-mail.';
    else if (!isValidEmail(email))   e.email    = 'E-mail inválido.';
    if (!password)                   e.password = 'Informe uma senha.';
    else if (!isStrongPwd(password)) e.password = 'Mínimo de 6 caracteres.';
    if (!confirm)                    e.confirm  = 'Confirme sua senha.';
    else if (confirm !== password)   e.confirm  = 'As senhas não coincidem.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) return;
    
    setLoading(true);
    try {
      const { user: firebaseUser } = await createUserWithEmailAndPassword(auth, email.trim(), password);

      if (firebaseUser) {
        await setDoc(doc(db, 'users', firebaseUser.uid), {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          name: 'Novo Administrador',
          role: 'admin',      
          familyId: null,     
          createdAt: serverTimestamp(),
        });
      }

    } catch (err: any) {
      Alert.alert('Erro', 'Falha ao criar conta.');
    } finally {
      setLoading(false);
    }
  };

  const pwdStrength = password.length === 0 ? 0 : password.length < 6 ? 1 : password.length < 10 ? 2 : 3;
  const strengthColors = ['#E5E7EB', C.error, C.indigo, C.success];
  const strengthLabels = ['', 'Fraca', 'Boa', 'Forte'];

  return (
    <View style={styles.formCard}>
      <View style={styles.registerHeader}>
        <View style={styles.registerIcon}>
          <Ionicons name="person-add-outline" size={28} color={C.white} />
        </View>
        <Text style={styles.registerTitle}>Criar conta</Text>
        <Text style={styles.registerSub}>Você será o admin do clã familiar</Text>
      </View>

      <View style={styles.formBody}>
        <Field label="E-mail" value={email}
          onChangeText={t => { setEmail(t); setErrors(e => ({ ...e, email: undefined })); }}
          error={errors.email} keyboardType="email-address" icon="mail-outline" />

        <Field label="Senha" value={password}
          onChangeText={t => { setPassword(t); setErrors(e => ({ ...e, password: undefined })); }}
          error={errors.password} secure icon="lock-closed-outline" />

        {password.length > 0 && (
          <View style={styles.strengthRow}>
            {[1, 2, 3].map(i => (
              <View key={i} style={[styles.strengthBar,
                { backgroundColor: i <= pwdStrength ? strengthColors[pwdStrength] : C.border }]} />
            ))}
            <Text style={[styles.strengthLabel, { color: strengthColors[pwdStrength] }]}>
              {strengthLabels[pwdStrength]}
            </Text>
          </View>
        )}

        <Field label="Confirmar senha" value={confirm}
          onChangeText={t => { setConfirm(t); setErrors(e => ({ ...e, confirm: undefined })); }}
          error={errors.confirm} secure icon="shield-checkmark-outline" />

        <TouchableOpacity style={[styles.registerBtn, loading && styles.btnDisabled]}
          onPress={handleRegister} disabled={loading} activeOpacity={0.88}>
          {loading ? <ActivityIndicator color={C.white} /> : <Text style={styles.btnText}>Criar minha conta</Text>}
        </TouchableOpacity>

        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Já tem uma conta?</Text>
          <TouchableOpacity onPress={onGoLogin}>
            <Text style={switchLinkStyle}> Fazer login</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

// ─── Tela raiz ────────────────────────────────────────────────
export function LoginScreen() {
  const [mode, setMode] = useState<'login' | 'register'>('login');

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />
      <View style={styles.bgCircle1} />
      <View style={styles.bgCircle2} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {mode === 'login'
          ? <LoginForm    onGoRegister={() => setMode('register')} />
          : <RegisterForm onGoLogin={()    => setMode('login')}    />
        }
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// Pequeno ajuste para garantir consistência no estilo do link
const switchLinkStyle = { fontSize: 14, color: C.indigo, fontWeight: '700' as const };

// ─── Styles ───────────────────────────────────────────────────
const styles = StyleSheet.create({
  screen:   { flex: 1, backgroundColor: C.bg },
  scroll:   { flexGrow: 1, justifyContent: 'center', padding: 20 },
  bgCircle1: { position: 'absolute', width: 280, height: 280, borderRadius: 140, backgroundColor: C.indigoLight, top: -80, right: -80, opacity: 0.6 },
  bgCircle2: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: C.indigoLight, bottom: -60, left: -60, opacity: 0.4 },

  formCard: { backgroundColor: C.white, borderRadius: 28, overflow: 'hidden', shadowColor: C.indigoDark, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.1, shadowRadius: 24, elevation: 8 },

  loginHeader:   { backgroundColor: C.indigo, alignItems: 'center', paddingTop: 32, paddingBottom: 28, paddingHorizontal: 24 },
  logoCircle:    { width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', marginBottom: 14, borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)' },
  logoText:      { fontSize: 22, fontWeight: '900', color: C.white, letterSpacing: 1 },
  loginTitle:    { fontSize: 22, fontWeight: '800', color: C.white, letterSpacing: -0.3 },
  loginSub:      { fontSize: 13, color: 'rgba(255,255,255,0.75)', marginTop: 4 },

  registerHeader: { backgroundColor: C.indigoDark, alignItems: 'center', paddingTop: 32, paddingBottom: 28, paddingHorizontal: 24 },
  registerIcon:   { width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center', marginBottom: 14, borderWidth: 2, borderColor: 'rgba(255,255,255,0.25)' },
  registerTitle:  { fontSize: 22, fontWeight: '800', color: C.white, letterSpacing: -0.3 },
  registerSub:    { fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 4 },

  formBody: { padding: 24 },

  primaryBtn:  { backgroundColor: C.indigo, borderRadius: 14, height: 54, alignItems: 'center', justifyContent: 'center', marginTop: 4, shadowColor: C.indigo, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  registerBtn: { backgroundColor: C.indigoDark, borderRadius: 14, height: 54, alignItems: 'center', justifyContent: 'center', marginTop: 4, shadowColor: C.indigoDark, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  btnDisabled: { opacity: 0.5 },
  btnText:     { color: C.white, fontWeight: '700', fontSize: 16, letterSpacing: 0.2 },

  switchRow:  { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  switchLabel:{ fontSize: 14, color: C.textMid },
  switchLink: { fontSize: 14, color: C.indigo, fontWeight: '700' },

  dividerRow:  { flexDirection: 'row', alignItems: 'center', marginVertical: 20, gap: 10 },
  dividerLine: { flex: 1, height: 1, backgroundColor: C.border },
  dividerText: { fontSize: 12, color: C.textSoft, fontWeight: '500' },

  googleBtn:        { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderWidth: 1.5, borderColor: C.border, borderRadius: 14, height: 50, opacity: 0.6 },
  googleBtnText:    { fontSize: 14, color: C.textSoft, fontWeight: '600' },
  comingSoonBadge:  { backgroundColor: C.indigoLight, borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2 },
  comingSoonText:   { fontSize: 10, color: C.indigo, fontWeight: '700' },

  strengthRow:  { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -6, marginBottom: 14 },
  strengthBar:  { flex: 1, height: 4, borderRadius: 99 },
  strengthLabel:{ fontSize: 11, fontWeight: '700', minWidth: 32 },
});