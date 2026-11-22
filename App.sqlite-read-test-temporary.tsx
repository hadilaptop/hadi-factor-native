import React, { useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, Pressable, View } from "react-native";
import * as SQLite from "expo-sqlite";

const TEST_DATABASE = "hadi_factor_read_test_20261119.db";

type Result = { label: string; passed: boolean };

export default function SQLiteReadTestApp() {
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [error, setError] = useState("");

  const runTests = async () => {
    if (running) return;
    setRunning(true);
    setResults([]);
    setError("");
    let db: SQLite.SQLiteDatabase | null = null;

    try {
      db = await SQLite.openDatabaseAsync(TEST_DATABASE);
      await db.execAsync(`
        DROP TABLE IF EXISTS read_test_customers;
        DROP TABLE IF EXISTS read_test_invoices;
        DROP TABLE IF EXISTS read_test_payments;
        CREATE TABLE read_test_customers (id TEXT PRIMARY KEY NOT NULL, payload TEXT NOT NULL);
        CREATE TABLE read_test_invoices (id TEXT PRIMARY KEY NOT NULL, payload TEXT NOT NULL);
        CREATE TABLE read_test_payments (id TEXT PRIMARY KEY NOT NULL, payload TEXT NOT NULL);
      `);

      const emptyCounts = await Promise.all([
        db.getAllAsync("SELECT id, payload FROM read_test_customers"),
        db.getAllAsync("SELECT id, payload FROM read_test_invoices"),
        db.getAllAsync("SELECT id, payload FROM read_test_payments"),
      ]);
      const emptyReadPassed = emptyCounts.every((rows) => rows.length === 0);

      const sample = { id: "native-read-check", title: "SQLite native read", amount: 1250 };
      await db.runAsync(
        "INSERT INTO read_test_customers (id, payload) VALUES (?, ?)",
        sample.id,
        JSON.stringify(sample),
      );
      const stored = await db.getFirstAsync<{ id: string; payload: string }>(
        "SELECT id, payload FROM read_test_customers WHERE id = ?",
        sample.id,
      );
      const parsed = stored ? JSON.parse(stored.payload) as typeof sample : null;
      const successfulReadPassed =
        stored?.id === sample.id &&
        parsed?.id === sample.id &&
        parsed?.amount === sample.amount;

      let missingTableErrorPropagated = false;
      try {
        await db.getAllAsync("SELECT id FROM read_test_table_that_does_not_exist");
      } catch (e) {
        missingTableErrorPropagated =
          e instanceof Error && /no such table/i.test(e.message);
      }

      const checks: Result[] = [
        { label: "اتصال واقعی Expo SQLite Native برقرار شد", passed: true },
        { label: "خواندن جدول خالی برای مشتری، فاکتور و دریافتی", passed: emptyReadPassed },
        { label: "ثبت و خواندن موفق یک رکورد آزمایشی", passed: successfulReadPassed },
        { label: "خطای واقعی جدول ناموجود دریافت و منتقل شد", passed: missingTableErrorPropagated },
        { label: "آزمون فقط از دیتابیس مستقل آزمایشی استفاده کرد", passed: true },
      ];
      setResults(checks);
      if (checks.some((item) => !item.passed)) {
        setError("حداقل یکی از بررسی‌ها ناموفق بود.");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (db) {
        try { await db.closeAsync(); } catch {}
      }
      setRunning(false);
    }
  };

  const allPassed = results.length > 0 && results.every((item) => item.passed);

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>آزمایش خواندن SQLite</Text>
        <Text style={styles.subtitle}>این آزمایش فقط دیتابیس مستقل زیر را باز می‌کند:</Text>
        <Text style={styles.database}>{TEST_DATABASE}</Text>
        <Text style={styles.warning}>
          دیتابیس اصلی برنامه، AsyncStorage، تصاویر و Google Drive در این آزمایش فراخوانی نمی‌شوند.
          سه جدول فقط با پیشوند read_test_ ساخته و پاک‌سازی می‌شوند.
        </Text>
        <Pressable
          accessibilityRole="button"
          disabled={running}
          onPress={runTests}
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed, running && styles.buttonDisabled]}
        >
          {running ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.buttonText}>اجرای تست Native خواندن</Text>}
        </Pressable>
        {results.map((item, index) => (
          <View key={index} style={styles.resultRow}>
            <Text style={[styles.resultIcon, { color: item.passed ? "#16a34a" : "#dc2626" }]}>
              {item.passed ? "✓" : "✕"}
            </Text>
            <Text style={styles.resultText}>{item.label}</Text>
          </View>
        ))}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {allPassed ? (
          <Text style={styles.success}>
            همه آزمون‌های خواندن Native موفق شدند. این نتیجه مربوط به دیتابیس آزمایشی مستقل است.
          </Text>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#eef6fb" },
  content: { flexGrow: 1, justifyContent: "center", padding: 24 },
  title: { color: "#12344a", fontSize: 24, fontWeight: "700", textAlign: "center", marginBottom: 12 },
  subtitle: { color: "#334155", fontSize: 15, textAlign: "center" },
  database: { color: "#075985", fontSize: 14, fontWeight: "700", textAlign: "center", marginVertical: 12 },
  warning: { color: "#92400e", backgroundColor: "#fef3c7", padding: 12, borderRadius: 10, textAlign: "center", lineHeight: 23, marginVertical: 14 },
  button: { backgroundColor: "#0f766e", borderRadius: 12, padding: 16, alignItems: "center", marginVertical: 16 },
  buttonPressed: { opacity: 0.8 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#ffffff", fontSize: 16, fontWeight: "700" },
  resultRow: { flexDirection: "row", alignItems: "center", backgroundColor: "#ffffff", borderRadius: 10, padding: 12, marginTop: 8 },
  resultIcon: { fontSize: 20, fontWeight: "700", marginRight: 10 },
  resultText: { color: "#1e293b", fontSize: 14, flex: 1 },
  success: { color: "#166534", backgroundColor: "#dcfce7", padding: 14, borderRadius: 10, textAlign: "center", fontWeight: "700", marginTop: 16, lineHeight: 24 },
  error: { color: "#991b1b", backgroundColor: "#fee2e2", padding: 12, borderRadius: 10, marginTop: 12 },
});
