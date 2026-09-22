// ErrorBoundary — catches a render-time crash anywhere below it and shows
// the actual error instead of an unmounted, silent blank screen. React
// Navigation's bottom tabs mount each tab lazily on first focus, so a crash
// in one tab's screen previously took down that tab's content with nothing
// visible and no clue why. Wrapping each tab's stack root here means a
// crash stays contained to that tab and is visible, not guessed at.
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors } from '@/theme';

interface Props {
  children: React.ReactNode;
  /** Shown above the error so it's obvious which part of the app crashed. */
  label?: string;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // eslint-disable-next-line no-console
    console.error(`[ErrorBoundary${this.props.label ? ` — ${this.props.label}` : ''}]`, error, info.componentStack);
  }

  handleReset = () => this.setState({ error: null });

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <View style={styles.root}>
        <Text style={styles.title}>Something broke{this.props.label ? ` in ${this.props.label}` : ''}</Text>
        <Text style={styles.message}>{error.message || String(error)}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={this.handleReset} activeOpacity={0.85}>
          <Text style={styles.retryText}>Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 12 },
  title: { fontFamily: 'Nunito_900Black', fontSize: 18, color: colors.ink, textAlign: 'center' },
  message: { fontFamily: 'Nunito_600SemiBold', fontSize: 13, color: colors.error, textAlign: 'center' },
  retryBtn: {
    marginTop: 8, height: 46, paddingHorizontal: 22, borderRadius: 23,
    borderWidth: 2, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center',
  },
  retryText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13.5, color: colors.ink },
});

export default ErrorBoundary;
