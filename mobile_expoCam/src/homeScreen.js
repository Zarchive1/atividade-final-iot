import React, { useEffect, useRef, useState } from "react";
import { View, Text, Button, StyleSheet, Switch } from "react-native";
import { useNavigation } from "@react-navigation/native";
import api from "./axios/axios";

const HomeScreen = () => {
  const navigation = useNavigation();
  const [stateLED, setStateLED] = useState({ value: null });
  const [luminosidade, setLuminosidade] = useState(null);
  const [automaticMode, setAutomaticMode] = useState(false);
  const [limiteLuz, setLimiteLuz] = useState(50);
  const [mensagem, setMensagem] = useState("Sincronizando...");
  const [enviando, setEnviando] = useState(false);
  const ocupado = useRef(false);

  // Consulta os dois feeds sem sobrepor requisições
  async function atualizarDados() {
    if (ocupado.current) return;
    ocupado.current = true;

    try {
      const [respostaLED, respostaLDR] = await Promise.all([
        api.getLED(),
        api.getLuminosidade(),
      ]);
      const valorLED = String(respostaLED.data.value).trim().toLowerCase();
      const valorLDR = Number(respostaLDR.data.value);

      if (valorLED === "true" || valorLED === "false") {
        setStateLED({ value: valorLED === "true" });
      }
      if (Number.isFinite(valorLDR) && valorLDR >= 0 && valorLDR <= 100) {
        setLuminosidade(valorLDR);
      }
      setMensagem("Dados sincronizados");
    } catch (error) {
      setMensagem("Não foi possível consultar os feeds.");
    } finally {
      ocupado.current = false;
    }
  }

  // Consulta imediatamente e depois a cada 3 segundos
  useEffect(() => {
    atualizarDados();
    const intervalo = setInterval(atualizarDados, 3000);
    return () => clearInterval(intervalo);
  }, []);

  // Publica um novo comando apenas quando o usuário toca no botão
  async function ledToggle() {
    if (ocupado.current || stateLED.value === null) return;
    ocupado.current = true;
    setEnviando(true);
    const novoEstado = !stateLED.value;

    try {
      await api.toggleLED({ value: String(novoEstado) });
      setStateLED({ value: novoEstado });
      setMensagem("Comando enviado");
    } catch (error) {
      setMensagem("Não foi possível enviar o comando.");
    } finally {
      ocupado.current = false;
      setEnviando(false);
    }
  }

  // Alterna o modo automático
  async function toggleModoAutomatico() {
    if (ocupado.current) return;
    ocupado.current = true;
    setEnviando(true);
    const novoModo = !automaticMode;

    try {
      await api.publicarModoAutomatico(novoModo);
      setAutomaticMode(novoModo);
      setMensagem(novoModo ? "Modo automático ativado" : "Modo manual retomado");
    } catch (error) {
      setMensagem("Não foi possível alterar o modo.");
    } finally {
      ocupado.current = false;
      setEnviando(false);
    }
  }

  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Text style={{ fontSize: 24, marginBottom: 20 }}>
        Controle de Luminosidade
      </Text>

      <Switch
        title="Modo Automático"
        value={automaticMode}
        onValueChange={toggleModoAutomatico}
        trackColor={{ false: "red", true: "green" }}
      />

      <Text>{automaticMode ? "Modo automático ativo" : "Modo manual"}</Text>

      {/* Mensagem quando comandos estão bloqueados */}
      {automaticMode && (
        <Text style={{ color: "red", marginTop: 10, marginBottom: 10 }}>
          Comandos manuais bloqueados no modo automático
        </Text>
      )}

      {/* Slider para ajustar o limite de luz -->
      <Slider
        minimumValue={0}
        maximumValue={100}
        value={limiteLuz}
        onValueChange={(value) => setLimiteLuz(value)}
        style={{ width: 300 }}
        aria-label="Limite de luminosidade (0 a 100)"
      />

      <Text>Limite de luz: {limiteLuz}</Text>

      {/* Botões de LED desabilitados em modo automático */}
      <View style={{ flexDirection: "horizontal", marginTop: 20, alignItems: "center" }}>
        <Button
          title={automaticMode ? "Modo automático ativo" : "Ligar LED"}
          onPress={automaticMode ? null : ledToggle}
          disabled={automaticMode || enviando || stateLED.value === null}
          color="#164E82"
        />
        <Button
          title={automaticMode ? "Modo automático ativo" : "Desligar LED"}
          onPress={automaticMode ? null : () => ledToggle(false)}
          disabled={automaticMode || enviando || stateLED.value === null}
          color="#164E82"
        />
      </View>

      <Button
        title="Ver Câmera"
        onPress={() => navigation.navigate("Cam")}
        color="blue"
      />
    </View>
  );
};

export default HomeScreen;