import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Alert, ScrollView, Modal } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MapScreen from '../components/MapScreen';

// ========== CONFIGURAÇÃO DO BANCO DE DADOS ==========
const CHAVES = {
  PRODUTOS: '@vendas_offline_produtos',
  VENDAS: '@vendas_offline_vendas',
  CLIENTES: '@vendas_offline_clientes',
  ROTAS: '@vendas_offline_rotas'
};

// Status do cliente
const STATUS_CLIENTE = {
  PAGO: 'pago',
  A_RECEBER: 'a_receber',
  EXCLUIDO: 'excluido'
};

// Status da visita
const STATUS_VISITA = {
  VENDA: 'venda',
  PROMESSA: 'promessa',
  RECUSADO: 'recusado',
  VISITA: 'visita'
};

const initDatabase = async () => {
  try {
    const produtos = await AsyncStorage.getItem(CHAVES.PRODUTOS);
    const vendas = await AsyncStorage.getItem(CHAVES.VENDAS);
    const clientes = await AsyncStorage.getItem(CHAVES.CLIENTES);
    const rotas = await AsyncStorage.getItem(CHAVES.ROTAS);
    
    if (!produtos) await AsyncStorage.setItem(CHAVES.PRODUTOS, JSON.stringify([]));
    if (!vendas) await AsyncStorage.setItem(CHAVES.VENDAS, JSON.stringify([]));
    if (!clientes) await AsyncStorage.setItem(CHAVES.CLIENTES, JSON.stringify([]));
    if (!rotas) await AsyncStorage.setItem(CHAVES.ROTAS, JSON.stringify([]));
    
    console.log('✅ Banco de dados inicializado');
    return true;
  } catch (error) {
    console.error('❌ Erro ao inicializar banco:', error);
    return false;
  }
};

// ========== FUNÇÕES PRODUTOS ==========
const addProduto = async (nome, preco, estoque) => {
  try {
    const produtosStr = await AsyncStorage.getItem(CHAVES.PRODUTOS);
    const produtos = JSON.parse(produtosStr) || [];
    
    const novoProduto = {
      id: Date.now(),
      nome,
      preco: parseFloat(preco),
      estoque: parseInt(estoque || 0),
      dataCadastro: new Date().toISOString()
    };
    
    produtos.push(novoProduto);
    await AsyncStorage.setItem(CHAVES.PRODUTOS, JSON.stringify(produtos));
    return novoProduto.id;
  } catch (error) {
    throw error;
  }
};

const getProdutos = async () => {
  try {
    const produtosStr = await AsyncStorage.getItem(CHAVES.PRODUTOS);
    return JSON.parse(produtosStr) || [];
  } catch (error) {
    return [];
  }
};

// ========== FUNÇÕES VENDAS ==========
const addVenda = async (itens, total, clienteId, statusVisita) => {
  try {
    const vendasStr = await AsyncStorage.getItem(CHAVES.VENDAS);
    const vendas = JSON.parse(vendasStr) || [];
    
    const novaVenda = {
      id: Date.now(),
      data: new Date().toLocaleString(),
      itens: itens.map(item => ({
        id: item.id,
        nome: item.nome,
        preco: item.preco,
        quantidade: item.quantidade
      })),
      total: total,
      clienteId: clienteId,
      statusVisita: statusVisita,
      timestamp: new Date().toISOString()
    };
    
    vendas.push(novaVenda);
    await AsyncStorage.setItem(CHAVES.VENDAS, JSON.stringify(vendas));
    
    // Atualizar status do cliente se venda foi realizada
    if (statusVisita === STATUS_VISITA.VENDA) {
      await atualizarStatusCliente(clienteId, STATUS_CLIENTE.A_RECEBER);
    }
    
    return novaVenda.id;
  } catch (error) {
    throw error;
  }
};

const getVendas = async () => {
  try {
    const vendasStr = await AsyncStorage.getItem(CHAVES.VENDAS);
    const vendas = JSON.parse(vendasStr) || [];
    return vendas.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  } catch (error) {
    return [];
  }
};

// ========== FUNÇÕES CLIENTES ==========
const addCliente = async (nome, endereco, telefone, email) => {
  try {
    const clientesStr = await AsyncStorage.getItem(CHAVES.CLIENTES);
    const clientes = JSON.parse(clientesStr) || [];
    
    // Coordenadas simuladas
    const latitude = -23.5505 + (Math.random() * 0.1 - 0.05);
    const longitude = -46.6333 + (Math.random() * 0.1 - 0.05);
    
    const novoCliente = {
      id: Date.now(),
      nome,
      endereco,
      telefone: telefone || '',
      email: email || '',
      latitude,
      longitude,
      status: STATUS_CLIENTE.A_RECEBER, // padrão
      visitas: [],
      totalCompras: 0,
      totalPago: 0,
      totalAReceber: 0,
      dataCadastro: new Date().toISOString()
    };
    
    clientes.push(novoCliente);
    await AsyncStorage.setItem(CHAVES.CLIENTES, JSON.stringify(clientes));
    return novoCliente.id;
  } catch (error) {
    throw error;
  }
};

const getClientes = async () => {
  try {
    const clientesStr = await AsyncStorage.getItem(CHAVES.CLIENTES);
    return JSON.parse(clientesStr) || [];
  } catch (error) {
    return [];
  }
};

const getClientesPorStatus = async (status) => {
  try {
    const clientes = await getClientes();
    return clientes.filter(cliente => cliente.status === status);
  } catch (error) {
    return [];
  }
};

const atualizarStatusCliente = async (clienteId, novoStatus) => {
  try {
    const clientesStr = await AsyncStorage.getItem(CHAVES.CLIENTES);
    const clientes = JSON.parse(clientesStr) || [];
    
    const clientesAtualizados = clientes.map(cliente => 
      cliente.id === clienteId 
        ? { ...cliente, status: novoStatus }
        : cliente
    );
    
    await AsyncStorage.setItem(CHAVES.CLIENTES, JSON.stringify(clientesAtualizados));
    return true;
  } catch (error) {
    return false;
  }
};

const registrarVisita = async (clienteId, statusVisita, observacoes = '') => {
  try {
    const clientesStr = await AsyncStorage.getItem(CHAVES.CLIENTES);
    const clientes = JSON.parse(clientesStr) || [];
    
    const visita = {
      id: Date.now(),
      data: new Date().toLocaleString(),
      clienteId,
      statusVisita,
      observacoes,
      timestamp: new Date().toISOString()
    };
    
    const clientesAtualizados = clientes.map(cliente => 
      cliente.id === clienteId 
        ? { 
            ...cliente, 
            visitas: [...cliente.visitas, visita],
            ultimaVisita: new Date().toLocaleString()
          }
        : cliente
    );
    
    await AsyncStorage.setItem(CHAVES.CLIENTES, JSON.stringify(clientesAtualizados));
    return true;
  } catch (error) {
    return false;
  }
};

// ========== FUNÇÕES ROTAS ==========
const criarRota = async (clientesIds, nomeRota) => {
  try {
    const rotasStr = await AsyncStorage.getItem(CHAVES.ROTAS);
    const rotas = JSON.parse(rotasStr) || [];
    
    const novaRota = {
      id: Date.now(),
      nome: nomeRota,
      clientesIds: clientesIds,
      dataCriacao: new Date().toISOString(),
      concluida: false
    };
    
    rotas.push(novaRota);
    await AsyncStorage.setItem(CHAVES.ROTAS, JSON.stringify(rotas));
    return novaRota.id;
  } catch (error) {
    throw error;
  }
};

const getRotas = async () => {
  try {
    const rotasStr = await AsyncStorage.getItem(CHAVES.ROTAS);
    return JSON.parse(rotasStr) || [];
  } catch (error) {
    return [];
  }
};

// ========== COMPONENTE PRINCIPAL ==========
export default function App() {
  // Estados principais
  const [produtosLista, setProdutosLista] = useState([]);
  const [clientesLista, setClientesLista] = useState([]);
  const [clientesPagos, setClientesPagos] = useState([]);
  const [clientesAReceber, setClientesAReceber] = useState([]);
  const [clientesExcluidos, setClientesExcluidos] = useState([]);
  const [vendasLista, setVendasLista] = useState([]);
  const [rotasLista, setRotasLista] = useState([]);
  
  // Estados formulários
  const [nomeProduto, setNomeProduto] = useState('');
  const [precoProduto, setPrecoProduto] = useState('');
  const [estoqueProduto, setEstoqueProduto] = useState('');
  
  const [clienteNome, setClienteNome] = useState('');
  const [clienteEndereco, setClienteEndereco] = useState('');
  const [clienteTelefone, setClienteTelefone] = useState('');
  const [clienteEmail, setClienteEmail] = useState('');
  
  // Estados vendas
  const [carrinho, setCarrinho] = useState([]);
  const [clienteSelecionado, setClienteSelecionado] = useState(null);
  const [statusVisitaSelecionado, setStatusVisitaSelecionado] = useState(STATUS_VISITA.VENDA);
  const [observacoesVisita, setObservacoesVisita] = useState('');
  
  // Estados interface
  const [telaAtiva, setTelaAtiva] = useState('produtos');
  const [modalClienteVisible, setModalClienteVisible] = useState(false);
  const [modalStatusVisible, setModalStatusVisible] = useState(false);
  const [modalRotaVisible, setModalRotaVisible] = useState(false);
  const [nomeRota, setNomeRota] = useState('');
  const [clientesSelecionadosRota, setClientesSelecionadosRota] = useState([]);

  // ========== INICIALIZAÇÃO ==========
  useEffect(() => {
    const inicializar = async () => {
      const sucesso = await initDatabase();
      if (sucesso) {
        await loadTodosDados();
        console.log('✅ App inicializado com sucesso');
      } else {
        Alert.alert('❌ Erro', 'Não foi possível inicializar o banco de dados');
      }
    };
    
    inicializar();
  }, []);

  const loadTodosDados = async () => {
    await loadProdutos();
    await loadClientes();
    await loadVendas();
    await loadRotas();
  };

  const loadProdutos = async () => {
    const lista = await getProdutos();
    setProdutosLista(lista);
  };

  const loadClientes = async () => {
    const lista = await getClientes();
    setClientesLista(lista);
    
    const pagos = await getClientesPorStatus(STATUS_CLIENTE.PAGO);
    const aReceber = await getClientesPorStatus(STATUS_CLIENTE.A_RECEBER);
    const excluidos = await getClientesPorStatus(STATUS_CLIENTE.EXCLUIDO);
    
    setClientesPagos(pagos);
    setClientesAReceber(aReceber);
    setClientesExcluidos(excluidos);
  };

  const loadVendas = async () => {
    const lista = await getVendas();
    setVendasLista(lista);
  };

  const loadRotas = async () => {
    const lista = await getRotas();
    setRotasLista(lista);
  };

  // ========== HANDLERS PRODUTOS ==========
  const handleAddProduto = async () => {
    if (!nomeProduto || !precoProduto) {
      Alert.alert('⚠️ Atenção', 'Digite nome e preço');
      return;
    }

    try {
      await addProduto(nomeProduto, precoProduto, estoqueProduto);
      Alert.alert('✅ Sucesso', 'Produto cadastrado!');
      setNomeProduto('');
      setPrecoProduto('');
      setEstoqueProduto('');
      await loadProdutos();
    } catch (error) {
      Alert.alert('❌ Erro', 'Não foi possível salvar');
    }
  };

  // ========== HANDLERS CLIENTES ==========
  const handleAddCliente = async () => {
    if (!clienteNome || !clienteEndereco) {
      Alert.alert('⚠️ Atenção', 'Digite nome e endereço do cliente');
      return;
    }

    try {
      await addCliente(clienteNome, clienteEndereco, clienteTelefone, clienteEmail);
      Alert.alert('✅ Sucesso', 'Cliente cadastrado!');
      setClienteNome('');
      setClienteEndereco('');
      setClienteTelefone('');
      setClienteEmail('');
      await loadClientes();
    } catch (error) {
      Alert.alert('❌ Erro', 'Não foi possível cadastrar cliente');
    }
  };

  const handleMudarStatusCliente = async (clienteId, novoStatus) => {
    try {
      await atualizarStatusCliente(clienteId, novoStatus);
      await loadClientes();
      Alert.alert('✅ Status Alterado', `Cliente movido para ${novoStatus}`);
    } catch (error) {
      Alert.alert('❌ Erro', 'Não foi possível alterar status');
    }
  };

  // ========== HANDLERS VENDAS ==========
  const adicionarAoCarrinho = (produto) => {
    const itemExistente = carrinho.find(item => item.id === produto.id);
    
    if (itemExistente) {
      const novoCarrinho = carrinho.map(item =>
        item.id === produto.id
          ? { ...item, quantidade: item.quantidade + 1 }
          : item
      );
      setCarrinho(novoCarrinho);
    } else {
      setCarrinho([
        ...carrinho,
        {
          ...produto,
          quantidade: 1
        }
      ]);
    }
  };

  const removerDoCarrinho = (produtoId) => {
    setCarrinho(carrinho.filter(item => item.id !== produtoId));
  };

  const atualizarQuantidade = (produtoId, novaQuantidade) => {
    if (novaQuantidade < 1) {
      removerDoCarrinho(produtoId);
      return;
    }
    
    const novoCarrinho = carrinho.map(item =>
      item.id === produtoId
        ? { ...item, quantidade: novaQuantidade }
        : item
    );
    setCarrinho(novoCarrinho);
  };

  const calcularTotal = () => {
    return carrinho.reduce((total, item) => 
      total + (item.preco * item.quantidade), 0);
  };

  const finalizarVenda = async () => {
    if (carrinho.length === 0) {
      Alert.alert('⚠️ Atenção', 'Adicione produtos ao carrinho');
      return;
    }

    if (!clienteSelecionado) {
      Alert.alert('⚠️ Atenção', 'Selecione um cliente');
      return;
    }

    try {
      const total = calcularTotal();
      await addVenda(carrinho, total, clienteSelecionado.id, statusVisitaSelecionado);
      
      // Registrar a visita
      await registrarVisita(clienteSelecionado.id, statusVisitaSelecionado, observacoesVisita);
      
      let mensagem = '';
      switch (statusVisitaSelecionado) {
        case STATUS_VISITA.VENDA:
          mensagem = `✅ Venda realizada! Total: R$ ${total.toFixed(2)}`;
          break;
        case STATUS_VISITA.PROMESSA:
          mensagem = '✅ Promessa de compra registrada';
          break;
        case STATUS_VISITA.RECUSADO:
          mensagem = '✅ Recusa registrada';
          break;
        case STATUS_VISITA.VISITA:
          mensagem = '✅ Visita registrada';
          break;
      }
      
      Alert.alert('Sucesso', mensagem);
      
      // Resetar estado
      setCarrinho([]);
      setClienteSelecionado(null);
      setStatusVisitaSelecionado(STATUS_VISITA.VENDA);
      setObservacoesVisita('');
      
      await loadVendas();
      await loadClientes();
      setTelaAtiva('historico');
    } catch (error) {
      Alert.alert('❌ Erro', 'Não foi possível registrar');
    }
  };

  // ========== HANDLERS ROTAS ==========
  const handleCriarRota = async () => {
    if (clientesSelecionadosRota.length === 0) {
      Alert.alert('⚠️ Atenção', 'Selecione clientes para a rota');
      return;
    }

    if (!nomeRota) {
      Alert.alert('⚠️ Atenção', 'Digite um nome para a rota');
      return;
    }

    try {
      await criarRota(clientesSelecionadosRota, nomeRota);
      Alert.alert('✅ Sucesso', 'Rota criada!');
      setNomeRota('');
      setClientesSelecionadosRota([]);
      setModalRotaVisible(false);
      await loadRotas();
    } catch (error) {
      Alert.alert('❌ Erro', 'Não foi possível criar rota');
    }
  };

  const toggleClienteRota = (clienteId) => {
    if (clientesSelecionadosRota.includes(clienteId)) {
      setClientesSelecionadosRota(clientesSelecionadosRota.filter(id => id !== clienteId));
    } else {
      setClientesSelecionadosRota([...clientesSelecionadosRota, clienteId]);
    }
  };

  // ========== FUNÇÃO PARA REGISTRAR VISITA VIA MAPA ==========
  const registrarVisitaNoMapa = async (clienteId, tipoVisita) => {
    try {
      const cliente = clientesLista.find(c => c.id === clienteId);
      if (!cliente) {
        Alert.alert('Erro', 'Cliente não encontrado');
        return false;
      }

      // Criar registro de visita (similar a venda mas sem produtos)
      const visita = {
        id: Date.now(),
        data: new Date().toLocaleString(),
        clienteId: clienteId,
        clienteNome: cliente.nome,
        tipo: tipoVisita,
        observacao: 'Registrado via mapa',
        produtos: [],
        total: 0,
        timestamp: new Date().toISOString()
      };

      // Adicionar ao histórico de vendas
      const novasVendas = [...vendasLista, visita];
      setVendasLista(novasVendas);
      await AsyncStorage.setItem(CHAVES.VENDAS, JSON.stringify(novasVendas));

      // Registrar visita no cliente
      await registrarVisita(clienteId, tipoVisita, 'Registrado via mapa');

      // Atualizar status do cliente se necessário
      if (tipoVisita === STATUS_VISITA.VENDA) {
        await atualizarStatusCliente(clienteId, STATUS_CLIENTE.A_RECEBER);
        await loadClientes();
      }

      Alert.alert('✅ Sucesso', `Visita ${tipoVisita} registrada para ${cliente.nome}`);
      await loadVendas();
      return true;
    } catch (error) {
      console.error('Erro ao registrar visita via mapa:', error);
      Alert.alert('❌ Erro', 'Não foi possível registrar a visita');
      return false;
    }
  };

  // ========== RENDERIZAÇÃO DAS TELAS ==========
  const renderProdutos = () => (
    <View style={styles.container}>
      <Text style={styles.title}>📦 PRODUTOS</Text>
      <Text style={styles.subtitle}>Cadastro e estoque</Text>
      
      <View style={styles.form}>
        <Text style={styles.label}>NOVO PRODUTO</Text>
        
        <TextInput
          style={styles.input}
          placeholder="Nome do produto"
          value={nomeProduto}
          onChangeText={setNomeProduto}
        />
        
        <TextInput
          style={styles.input}
          placeholder="Preço (ex: 19.99)"
          value={precoProduto}
          onChangeText={setPrecoProduto}
          keyboardType="numeric"
        />
        
        <TextInput
          style={styles.input}
          placeholder="Estoque (opcional)"
          value={estoqueProduto}
          onChangeText={setEstoqueProduto}
          keyboardType="numeric"
        />
        
        <TouchableOpacity style={styles.button} onPress={handleAddProduto}>
          <Text style={styles.buttonText}>💾 SALVAR PRODUTO</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.lista}>
        <Text style={styles.label}>PRODUTOS ({produtosLista.length})</Text>
        
        {produtosLista.length === 0 ? (
          <Text style={styles.empty}>Nenhum produto cadastrado</Text>
        ) : (
          <ScrollView style={styles.scrollInterno}>
            {produtosLista.map((item) => (
              <View key={item.id.toString()} style={styles.produto}>
                <Text style={styles.produtoNome}>📦 {item.nome}</Text>
                <Text style={styles.produtoPreco}>💰 R$ {item.preco.toFixed(2)}</Text>
                <Text style={styles.produtoEstoque}>📊 Estoque: {item.estoque}</Text>
                <TouchableOpacity 
                  style={styles.botaoPequeno}
                  onPress={() => adicionarAoCarrinho(item)}
                >
                  <Text style={styles.botaoPequenoTexto}>➕ Vender</Text>
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        )}
      </View>
    </View>
  );

  const renderVendas = () => (
    <View style={styles.container}>
      <Text style={styles.title}>🛒 VENDAS</Text>
      <Text style={styles.subtitle}>Selecione cliente e produtos</Text>
      
      {/* Seleção de Cliente */}
      <View style={styles.form}>
        <Text style={styles.label}>CLIENTE</Text>
        
        {clienteSelecionado ? (
          <View style={styles.clienteSelecionadoContainer}>
            <Text style={styles.clienteSelecionadoNome}>👤 {clienteSelecionado.nome}</Text>
            <TouchableOpacity 
              style={styles.botaoTrocarCliente}
              onPress={() => setModalClienteVisible(true)}
            >
              <Text style={styles.botaoTrocarClienteTexto}>Trocar</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.botaoRemoverCliente}
              onPress={() => setClienteSelecionado(null)}
            >
              <Text style={styles.botaoRemoverClienteTexto}>❌</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity 
            style={styles.botaoSelecionarCliente}
            onPress={() => setModalClienteVisible(true)}
          >
            <Text style={styles.botaoSelecionarClienteTexto}>👤 SELECIONAR CLIENTE</Text>
          </TouchableOpacity>
        )}
        
        {/* Status da Visita */}
        <Text style={[styles.label, {marginTop: 15}]}>STATUS DA VISITA</Text>
        <TouchableOpacity 
          style={styles.botaoStatusVisita}
          onPress={() => setModalStatusVisible(true)}
        >
          <Text style={styles.botaoStatusVisitaTexto}>
            {statusVisitaSelecionado === STATUS_VISITA.VENDA && '💰 VENDA REALIZADA'}
            {statusVisitaSelecionado === STATUS_VISITA.PROMESSA && '🤝 PROMESSA DE COMPRA'}
            {statusVisitaSelecionado === STATUS_VISITA.RECUSADO && '❌ RECUSOU COMPRAR'}
            {statusVisitaSelecionado === STATUS_VISITA.VISITA && '📝 VISITA SIMPLES'}
          </Text>
        </TouchableOpacity>
        
        {/* Observações */}
        <TextInput
          style={[styles.input, {marginTop: 10}]}
          placeholder="Observações (opcional)"
          value={observacoesVisita}
          onChangeText={setObservacoesVisita}
          multiline
        />
      </View>

      {/* Carrinho */}
      <View style={styles.lista}>
        <Text style={styles.label}>CARRINHO ({carrinho.length})</Text>
        
        {carrinho.length === 0 ? (
          <View style={styles.carrinhoVazio}>
            <Text style={styles.carrinhoVazioTexto}>Carrinho vazio</Text>
            <Text style={styles.carrinhoVazioSubtitulo}>Adicione produtos na tela de produtos</Text>
          </View>
        ) : (
          <ScrollView style={styles.scrollInterno}>
            {carrinho.map((item) => (
              <View key={item.id.toString()} style={styles.itemCarrinho}>
                <View style={styles.itemCarrinhoInfo}>
                  <Text style={styles.itemCarrinhoNome}>📦 {item.nome}</Text>
                  <Text style={styles.itemCarrinhoPreco}>R$ {item.preco.toFixed(2)}</Text>
                </View>
                
                <View style={styles.controleQuantidade}>
                  <TouchableOpacity 
                    style={styles.botaoQuantidade}
                    onPress={() => atualizarQuantidade(item.id, item.quantidade - 1)}
                  >
                    <Text style={styles.botaoQuantidadeTexto}>-</Text>
                  </TouchableOpacity>
                  
                  <Text style={styles.quantidadeTexto}>{item.quantidade}</Text>
                  
                  <TouchableOpacity 
                    style={styles.botaoQuantidade}
                    onPress={() => atualizarQuantidade(item.id, item.quantidade + 1)}
                  >
                    <Text style={styles.botaoQuantidadeTexto}>+</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={styles.botaoRemover}
                    onPress={() => removerDoCarrinho(item.id)}
                  >
                    <Text style={styles.botaoRemoverTexto}>❌</Text>
                  </TouchableOpacity>
                </View>
                
                <Text style={styles.itemCarrinhoSubtotal}>
                  Subtotal: R$ {(item.preco * item.quantidade).toFixed(2)}
                </Text>
              </View>
            ))}
            
            <View style={styles.resumoVenda}>
              <Text style={styles.totalTexto}>TOTAL: R$ {calcularTotal().toFixed(2)}</Text>
              <TouchableOpacity 
                style={[
                  styles.botaoFinalizar,
                  {backgroundColor: 
                    statusVisitaSelecionado === STATUS_VISITA.VENDA ? '#27ae60' :
                    statusVisitaSelecionado === STATUS_VISITA.PROMESSA ? '#f39c12' :
                    statusVisitaSelecionado === STATUS_VISITA.RECUSADO ? '#e74c3c' :
                    '#3498db'
                  }
                ]} 
                onPress={finalizarVenda}
                disabled={!clienteSelecionado}
              >
                <Text style={styles.botaoFinalizarTexto}>
                  {statusVisitaSelecionado === STATUS_VISITA.VENDA && '✅ FINALIZAR VENDA'}
                  {statusVisitaSelecionado === STATUS_VISITA.PROMESSA && '💾 SALVAR PROMESSA'}
                  {statusVisitaSelecionado === STATUS_VISITA.RECUSADO && '📝 REGISTRAR RECUSA'}
                  {statusVisitaSelecionado === STATUS_VISITA.VISITA && '📋 REGISTRAR VISITA'}
                </Text>
              </TouchableOpacity>
              
              {!clienteSelecionado && (
                <Text style={styles.avisoTexto}>Selecione um cliente para continuar</Text>
              )}
            </View>
          </ScrollView>
        )}
      </View>
      
      {/* Modal Seleção Cliente */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalClienteVisible}
        onRequestClose={() => setModalClienteVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Selecione um Cliente</Text>
            
            <ScrollView style={styles.modalScroll}>
              {clientesLista.map((cliente) => (
                <TouchableOpacity
                  key={cliente.id.toString()}
                  style={[
                    styles.clienteItemModal,
                    clienteSelecionado?.id === cliente.id && styles.clienteItemSelecionado
                  ]}
                  onPress={() => {
                    setClienteSelecionado(cliente);
                    setModalClienteVisible(false);
                  }}
                >
                  <Text style={styles.clienteNomeModal}>👤 {cliente.nome}</Text>
                  <Text style={styles.clienteEnderecoModal}>🏠 {cliente.endereco}</Text>
                  <Text style={styles.clienteStatusModal}>
                    Status: {cliente.status === STATUS_CLIENTE.PAGO ? '✅ Pago' : 
                            cliente.status === STATUS_CLIENTE.A_RECEBER ? '⏳ A Receber' : 
                            '❌ Excluído'}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            
            <TouchableOpacity
              style={styles.modalFechar}
              onPress={() => setModalClienteVisible(false)}
            >
              <Text style={styles.modalFecharTexto}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      
      {/* Modal Status Visita */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalStatusVisible}
        onRequestClose={() => setModalStatusVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Selecione o Status</Text>
            
            <TouchableOpacity
              style={[styles.botaoStatusOpcao, {backgroundColor: '#27ae60'}]}
              onPress={() => {
                setStatusVisitaSelecionado(STATUS_VISITA.VENDA);
                setModalStatusVisible(false);
              }}
            >
              <Text style={styles.botaoStatusOpcaoTexto}>💰 VENDA REALIZADA</Text>
              <Text style={styles.botaoStatusOpcaoDesc}>Cliente comprou produtos</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.botaoStatusOpcao, {backgroundColor: '#f39c12'}]}
              onPress={() => {
                setStatusVisitaSelecionado(STATUS_VISITA.PROMESSA);
                setModalStatusVisible(false);
              }}
            >
              <Text style={styles.botaoStatusOpcaoTexto}>🤝 PROMESSA DE COMPRA</Text>
              <Text style={styles.botaoStatusOpcaoDesc}>Compra na próxima visita</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.botaoStatusOpcao, {backgroundColor: '#e74c3c'}]}
              onPress={() => {
                setStatusVisitaSelecionado(STATUS_VISITA.RECUSADO);
                setModalStatusVisible(false);
              }}
            >
              <Text style={styles.botaoStatusOpcaoTexto}>❌ RECUSOU COMPRAR</Text>
              <Text style={styles.botaoStatusOpcaoDesc}>Não quer comprar agora</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.botaoStatusOpcao, {backgroundColor: '#3498db'}]}
              onPress={() => {
                setStatusVisitaSelecionado(STATUS_VISITA.VISITA);
                setModalStatusVisible(false);
              }}
            >
              <Text style={styles.botaoStatusOpcaoTexto}>📝 VISITA SIMPLES</Text>
              <Text style={styles.botaoStatusOpcaoDesc}>Apenas visita sem venda</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.modalFechar}
              onPress={() => setModalStatusVisible(false)}
            >
              <Text style={styles.modalFecharTexto}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );

  const renderHistorico = () => (
    <View style={styles.container}>
      <Text style={styles.title}>📊 HISTÓRICO</Text>
      <Text style={styles.subtitle}>Vendas e visitas registradas</Text>
      
      <View style={styles.lista}>
        <Text style={styles.label}>ÚLTIMAS VENDAS/VISITAS</Text>
        
        {vendasLista.length === 0 ? (
          <Text style={styles.empty}>Nenhum registro ainda</Text>
        ) : (
          <ScrollView style={styles.scrollInterno}>
            {vendasLista.map((venda) => {
              const cliente = clientesLista.find(c => c.id === venda.clienteId);
              return (
                <View key={venda.id.toString()} style={styles.vendaItem}>
                  <View style={styles.vendaHeader}>
                    <Text style={styles.vendaData}>🕒 {venda.data}</Text>
                    <View style={[
                      styles.statusBadge,
                      {backgroundColor: 
                        venda.statusVisita === STATUS_VISITA.VENDA ? '#27ae60' :
                        venda.statusVisita === STATUS_VISITA.PROMESSA ? '#f39c12' :
                        venda.statusVisita === STATUS_VISITA.RECUSADO ? '#e74c3c' :
                        '#3498db'
                      }
                    ]}>
                      <Text style={styles.statusBadgeTexto}>
                        {venda.statusVisita === STATUS_VISITA.VENDA && 'VENDA'}
                        {venda.statusVisita === STATUS_VISITA.PROMESSA && 'PROMESSA'}
                        {venda.statusVisita === STATUS_VISITA.RECUSADO && 'RECUSADO'}
                        {venda.statusVisita === STATUS_VISITA.VISITA && 'VISITA'}
                      </Text>
                    </View>
                  </View>
                  
                  <Text style={styles.vendaCliente}>
                    👤 {cliente ? cliente.nome : 'Cliente não encontrado'}
                  </Text>
                  
                  {venda.statusVisita === STATUS_VISITA.VENDA && (
                    <Text style={styles.vendaTotal}>💰 R$ {venda.total.toFixed(2)}</Text>
                  )}
                  
                  <Text style={styles.vendaItens}>
                    {venda.itens.map(i => `${i.quantidade}x ${i.nome}`).join(', ')}
                  </Text>
                </View>
              );
            })}
          </ScrollView>
        )}
      </View>
    </View>
  );

  const renderClientes = () => (
    <View style={styles.container}>
      <Text style={styles.title}>👥 CLIENTES</Text>
      <Text style={styles.subtitle}>Organizados por status</Text>
      
      {/* Formulário Novo Cliente */}
      <View style={styles.form}>
        <Text style={styles.label}>NOVO CLIENTE</Text>
        
        <TextInput
          style={styles.input}
          placeholder="Nome completo"
          value={clienteNome}
          onChangeText={setClienteNome}
        />
        
        <TextInput
          style={styles.input}
          placeholder="Endereço"
          value={clienteEndereco}
          onChangeText={setClienteEndereco}
        />
        
        <TextInput
          style={styles.input}
          placeholder="Telefone (opcional)"
          value={clienteTelefone}
          onChangeText={setClienteTelefone}
          keyboardType="phone-pad"
        />
        
        <TextInput
          style={styles.input}
          placeholder="Email (opcional)"
          value={clienteEmail}
          onChangeText={setClienteEmail}
          keyboardType="email-address"
        />
        
        <TouchableOpacity style={styles.button} onPress={handleAddCliente}>
          <Text style={styles.buttonText}>👤 CADASTRAR CLIENTE</Text>
        </TouchableOpacity>
      </View>
      
      {/* Abas de Status */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity 
          style={[styles.tab, styles.tabAtiva]}
          onPress={() => {}}
        >
          <Text style={styles.tabTexto}>✅ PAGOS ({clientesPagos.length})</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.tab, styles.tabAtiva]}
          onPress={() => {}}
        >
          <Text style={styles.tabTexto}>⏳ A RECEBER ({clientesAReceber.length})</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.tab, styles.tabAtiva]}
          onPress={() => {}}
        >
          <Text style={styles.tabTexto}>❌ EXCLUÍDOS ({clientesExcluidos.length})</Text>
        </TouchableOpacity>
      </View>
      
      {/* Lista de Clientes PAGOS */}
      <View style={styles.lista}>
        <Text style={styles.label}>✅ CLIENTES PAGOS</Text>
        
        {clientesPagos.length === 0 ? (
          <Text style={styles.empty}>Nenhum cliente pago</Text>
        ) : (
          <ScrollView style={styles.scrollInterno}>
            {clientesPagos.map((cliente) => (
              <View key={cliente.id.toString()} style={styles.clienteItem}>
                <View style={styles.clienteHeader}>
                  <Text style={styles.clienteNome}>👤 {cliente.nome}</Text>
                  <TouchableOpacity 
                    style={styles.botaoMover}
                    onPress={() => handleMudarStatusCliente(cliente.id, STATUS_CLIENTE.A_RECEBER)}
                  >
                    <Text style={styles.botaoMoverTexto}>⏳ Mover para A Receber</Text>
                  </TouchableOpacity>
                </View>
                
                <Text style={styles.clienteEndereco}>🏠 {cliente.endereco}</Text>
                {cliente.telefone && <Text style={styles.clienteTelefone}>📞 {cliente.telefone}</Text>}
                <Text style={styles.clienteVisitas}>👣 Visitas: {cliente.visitas.length}</Text>
                
                <View style={styles.botoesCliente}>
                  <TouchableOpacity 
                    style={styles.botaoVenderCliente}
                    onPress={() => {
                      setClienteSelecionado(cliente);
                      setTelaAtiva('vendas');
                    }}
                  >
                    <Text style={styles.botaoVenderClienteTexto}>🛒 Nova Venda</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>
        )}
      </View>
      
      {/* Lista de Clientes A RECEBER */}
      <View style={[styles.lista, {marginTop: 15}]}>
        <Text style={styles.label}>⏳ CLIENTES A RECEBER</Text>
        
        {clientesAReceber.length === 0 ? (
          <Text style={styles.empty}>Nenhum cliente a receber</Text>
        ) : (
          <ScrollView style={styles.scrollInterno}>
            {clientesAReceber.map((cliente) => (
              <View key={cliente.id.toString()} style={styles.clienteItem}>
                <View style={styles.clienteHeader}>
                  <Text style={styles.clienteNome}>👤 {cliente.nome}</Text>
                  <View style={styles.botoesStatus}>
                    <TouchableOpacity 
                      style={styles.botaoMoverPago}
                      onPress={() => handleMudarStatusCliente(cliente.id, STATUS_CLIENTE.PAGO)}
                    >
                      <Text style={styles.botaoMoverPagoTexto}>✅ Marcar como Pago</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity 
                      style={styles.botaoMoverExcluido}
                      onPress={() => handleMudarStatusCliente(cliente.id, STATUS_CLIENTE.EXCLUIDO)}
                    >
                      <Text style={styles.botaoMoverExcluidoTexto}>❌ Excluir</Text>
                    </TouchableOpacity>
                  </View>
                </View>
                
                <Text style={styles.clienteEndereco}>🏠 {cliente.endereco}</Text>
                <Text style={styles.clienteValorDevendo}>💰 Valor devido: R$ {cliente.totalAReceber?.toFixed(2) || '0.00'}</Text>
                <Text style={styles.clienteVisitas}>👣 Visitas: {cliente.visitas.length}</Text>
                
                <View style={styles.botoesCliente}>
                  <TouchableOpacity 
                    style={styles.botaoVenderCliente}
                    onPress={() => {
                      setClienteSelecionado(cliente);
                      setTelaAtiva('vendas');
                    }}
                  >
                    <Text style={styles.botaoVenderClienteTexto}>🛒 Nova Venda</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>
        )}
      </View>
      
      {/* Lista de Clientes EXCLUÍDOS */}
      <View style={[styles.lista, {marginTop: 15}]}>
        <Text style={styles.label}>❌ CLIENTES EXCLUÍDOS</Text>
        
        {clientesExcluidos.length === 0 ? (
          <Text style={styles.empty}>Nenhum cliente excluído</Text>
        ) : (
          <ScrollView style={styles.scrollInterno}>
            {clientesExcluidos.map((cliente) => (
              <View key={cliente.id.toString()} style={styles.clienteItem}>
                <View style={styles.clienteHeader}>
                  <Text style={styles.clienteNome}>👤 {cliente.nome}</Text>
                  <TouchableOpacity 
                    style={styles.botaoMover}
                    onPress={() => handleMudarStatusCliente(cliente.id, STATUS_CLIENTE.A_RECEBER)}
                  >
                    <Text style={styles.botaoMoverTexto}>↩️ Reativar Cliente</Text>
                  </TouchableOpacity>
                </View>
                
                <Text style={styles.clienteEndereco}>🏠 {cliente.endereco}</Text>
                <Text style={styles.clienteExcluido}>❌ Cliente excluído</Text>
                <Text style={styles.clienteVisitas}>👣 Visitas: {cliente.visitas.length}</Text>
              </View>
            ))}
          </ScrollView>
        )}
      </View>
    </View>
  );

  // ========== RENDERIZAÇÃO DO MAPA REAL ==========
  const renderMapa = () => (
    <View style={styles.container}>
      <Text style={styles.title}>🗺️ MAPA DE CLIENTES</Text>
      <Text style={styles.subtitle}>Toque em um cliente para registrar visita</Text>
      
      <MapScreen
        clientes={clientesLista}
        rotas={rotasLista}
        onRegistrarVisita={registrarVisitaNoMapa}
      />
      
      {/* Informações sobre o mapa */}
      <View style={styles.mapaInfo}>
        <Text style={styles.mapaInfoTitulo}>Legenda:</Text>
        <View style={styles.legendaItem}>
          <View style={[styles.legendaCor, {backgroundColor: '#27ae60'}]} />
          <Text style={styles.legendaTexto}>✅ Clientes Pagos</Text>
        </View>
        <View style={styles.legendaItem}>
          <View style={[styles.legendaCor, {backgroundColor: '#e74c3c'}]} />
          <Text style={styles.legendaTexto}>💰 Clientes a Receber</Text>
        </View>
        <View style={styles.legendaItem}>
          <View style={[styles.legendaCor, {backgroundColor: '#95a5a6'}]} />
          <Text style={styles.legendaTexto}>❌ Clientes Excluídos</Text>
        </View>
      </View>
    </View>
  );

  // ========== RENDERIZAÇÃO PRINCIPAL ==========
  return (
    <View style={styles.telaCompleta}>
      {/* Menu de navegação */}
      <View style={styles.menu}>
        <TouchableOpacity 
          style={[styles.menuItem, telaAtiva === 'produtos' && styles.menuItemAtivo]}
          onPress={() => setTelaAtiva('produtos')}
        >
          <Text style={styles.menuTexto}>📦 Produtos</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.menuItem, telaAtiva === 'vendas' && styles.menuItemAtivo]}
          onPress={() => setTelaAtiva('vendas')}
        >
          <Text style={styles.menuTexto}>🛒 Vendas</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.menuItem, telaAtiva === 'clientes' && styles.menuItemAtivo]}
          onPress={() => setTelaAtiva('clientes')}
        >
          <Text style={styles.menuTexto}>👥 Clientes</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.menuItem, telaAtiva === 'mapa' && styles.menuItemAtivo]}
          onPress={() => setTelaAtiva('mapa')}
        >
          <Text style={styles.menuTexto}>🗺️ Mapa</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.menuItem, telaAtiva === 'historico' && styles.menuItemAtivo]}
          onPress={() => setTelaAtiva('historico')}
        >
          <Text style={styles.menuTexto}>📊 Histórico</Text>
        </TouchableOpacity>
      </View>

      {/* Conteúdo da tela atual */}
      <ScrollView style={styles.conteudo}>
        {telaAtiva === 'produtos' && renderProdutos()}
        {telaAtiva === 'vendas' && renderVendas()}
        {telaAtiva === 'clientes' && renderClientes()}
        {telaAtiva === 'mapa' && renderMapa()}
        {telaAtiva === 'historico' && renderHistorico()}
      </ScrollView>

      <Text style={styles.footer}>✅ APP VENDAS OFFLINE - Mapa funcional</Text>
    </View>
  );
}

// ========== ESTILOS ==========
const styles = StyleSheet.create({
  // Novos estilos para as funcionalidades adicionadas
  clienteSelecionadoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ecf0f1',
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  clienteSelecionadoNome: {
    flex: 1,
    fontSize: 16,
    fontWeight: 'bold',
  },
  botaoTrocarCliente: {
    backgroundColor: '#3498db',
    padding: 5,
    borderRadius: 4,
    marginLeft: 5,
  },
  botaoTrocarClienteTexto: {
    color: 'white',
    fontSize: 12,
  },
  botaoRemoverCliente: {
    backgroundColor: '#e74c3c',
    padding: 5,
    borderRadius: 4,
    marginLeft: 5,
  },
  botaoRemoverClienteTexto: {
    color: 'white',
    fontSize: 12,
  },
  botaoSelecionarCliente: {
    backgroundColor: '#3498db',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  botaoSelecionarClienteTexto: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  botaoStatusVisita: {
    backgroundColor: '#2c3e50',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  botaoStatusVisitaTexto: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  itemCarrinhoInfo: {
    flex: 1,
  },
  controleQuantidade: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 5,
  },
  botaoQuantidade: {
    backgroundColor: '#3498db',
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 5,
  },
  botaoQuantidadeTexto: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  quantidadeTexto: {
    fontSize: 16,
    fontWeight: 'bold',
    marginHorizontal: 10,
  },
  itemCarrinhoSubtotal: {
    fontSize: 14,
    color: '#27ae60',
    fontWeight: 'bold',
    marginTop: 5,
  },
  avisoTexto: {
    color: '#e74c3c',
    textAlign: 'center',
    marginTop: 10,
    fontSize: 12,
  },
  // Modais
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 10,
    width: '90%',
    maxHeight: '80%',
  },
  modalContentGrande: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 10,
    width: '95%',
    maxHeight: '90%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  modalSubtitulo: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  modalScroll: {
    maxHeight: 300,
  },
  modalScrollGrande: {
    maxHeight: 400,
  },
  clienteItemModal: {
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#ecf0f1',
  },
  clienteItemSelecionado: {
    backgroundColor: '#ecf0f1',
  },
  clienteNomeModal: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  clienteEnderecoModal: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  clienteStatusModal: {
    fontSize: 12,
    color: '#3498db',
    marginTop: 2,
  },
  modalFechar: {
    marginTop: 15,
    padding: 10,
    alignItems: 'center',
  },
  modalFecharTexto: {
    color: '#e74c3c',
    fontSize: 16,
  },
  // Botões status visita
  botaoStatusOpcao: {
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    alignItems: 'center',
  },
  botaoStatusOpcaoTexto: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  botaoStatusOpcaoDesc: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    marginTop: 2,
  },
  // Clientes por status
  tabsContainer: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  tab: {
    flex: 1,
    padding: 10,
    alignItems: 'center',
    backgroundColor: '#ecf0f1',
    marginHorizontal: 2,
    borderRadius: 5,
  },
  tabAtiva: {
    backgroundColor: '#3498db',
  },
  tabTexto: {
    fontSize: 12,
    fontWeight: 'bold',
    color: 'white',
  },
  clienteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  botoesStatus: {
    flexDirection: 'row',
  },
  botaoMover: {
    backgroundColor: '#3498db',
    padding: 5,
    borderRadius: 4,
  },
  botaoMoverTexto: {
    color: 'white',
    fontSize: 10,
  },
  botaoMoverPago: {
    backgroundColor: '#27ae60',
    padding: 5,
    borderRadius: 4,
    marginRight: 5,
  },
  botaoMoverPagoTexto: {
    color: 'white',
    fontSize: 10,
  },
  botaoMoverExcluido: {
    backgroundColor: '#e74c3c',
    padding: 5,
    borderRadius: 4,
  },
  botaoMoverExcluidoTexto: {
    color: 'white',
    fontSize: 10,
  },
  clienteValorDevendo: {
    fontSize: 14,
    color: '#e74c3c',
    fontWeight: 'bold',
  },
  clienteExcluido: {
    fontSize: 12,
    color: '#e74c3c',
    fontStyle: 'italic',
  },
  botaoVenderCliente: {
    backgroundColor: '#27ae60',
    padding: 8,
    borderRadius: 4,
    alignItems: 'center',
    marginTop: 5,
  },
  botaoVenderClienteTexto: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  // Rotas
  rotaItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#ecf0f1',
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    marginBottom: 8,
  },
  rotaNome: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  rotaInfo: {
    fontSize: 12,
    color: '#7f8c8d',
    marginTop: 2,
  },
  rotaClientesScroll: {
    marginTop: 8,
  },
  rotaClienteChip: {
    backgroundColor: '#3498db',
    padding: 5,
    borderRadius: 15,
    marginRight: 5,
    paddingHorizontal: 10,
  },
  rotaClienteChipTexto: {
    color: 'white',
    fontSize: 12,
  },
  botaoIniciarRota: {
    backgroundColor: '#9b59b6',
    padding: 10,
    borderRadius: 5,
    alignItems: 'center',
    marginTop: 10,
  },
  botaoIniciarRotaTexto: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  // Modal criar rota
  clienteRotaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#ecf0f1',
  },
  clienteRotaItemSelecionado: {
    backgroundColor: '#ecf0f1',
  },
  clienteRotaCheckbox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: '#3498db',
    borderRadius: 4,
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clienteRotaCheckboxMarcado: {
    fontSize: 16,
  },
  clienteRotaInfo: {
    flex: 1,
  },
  clienteRotaNome: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  clienteRotaEndereco: {
    fontSize: 12,
    color: '#7f8c8d',
  },
  clienteRotaStatus: {
    fontSize: 11,
    color: '#3498db',
  },
  contadorClientes: {
    textAlign: 'center',
    marginVertical: 10,
    fontSize: 14,
    fontWeight: 'bold',
  },
  modalBotoes: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  modalBotao: {
    flex: 1,
    padding: 12,
    borderRadius: 5,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  modalBotaoCancelar: {
    backgroundColor: '#e74c3c',
  },
  modalBotaoConfirmar: {
    backgroundColor: '#27ae60',
  },
  modalBotaoTexto: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  // Histórico
  vendaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  statusBadgeTexto: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  vendaCliente: {
    fontSize: 14,
    color: '#2c3e50',
    marginBottom: 3,
  },
  // Estilos para o mapa
  mapaInfo: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 10,
    marginTop: 15,
    elevation: 2,
  },
  mapaInfoTitulo: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#2c3e50',
  },
  legendaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  legendaCor: {
    width: 20,
    height: 20,
    borderRadius: 10,
    marginRight: 10,
  },
  legendaTexto: {
    fontSize: 14,
    color: '#34495e',
  },
  // Estilos base
  telaCompleta: {
    flex: 1,
    backgroundColor: '#f0f8ff',
  },
  menu: {
    flexDirection: 'row',
    backgroundColor: '#2c3e50',
    paddingTop: 40,
    paddingBottom: 10,
  },
  menuItem: {
    flex: 1,
    alignItems: 'center',
    padding: 8,
  },
  menuItemAtivo: {
    backgroundColor: '#34495e',
    borderBottomWidth: 3,
    borderBottomColor: '#27ae60',
  },
  menuTexto: {
    color: 'white',
    fontSize: 11,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  conteudo: {
    flex: 1,
  },
  scrollInterno: {
    maxHeight: 400,
  },
  container: {
    padding: 15,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#2c3e50',
    marginTop: 10,
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    color: '#7f8c8d',
    marginBottom: 15,
  },
  form: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#34495e',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
    fontSize: 15,
    backgroundColor: '#f9f9f9',
  },
  button: {
    backgroundColor: '#27ae60',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 5,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  lista: {
    flex: 1,
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 10,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  empty: {
    textAlign: 'center',
    color: '#95a5a6',
    marginTop: 20,
    fontSize: 15,
  },
  produto: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#ecf0f1',
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    marginBottom: 8,
  },
  produtoNome: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  produtoPreco: {
    fontSize: 15,
    color: '#e74c3c',
    marginTop: 3,
    fontWeight: 'bold',
  },
  produtoEstoque: {
    fontSize: 13,
    color: '#3498db',
    marginTop: 2,
  },
  botaoPequeno: {
    backgroundColor: '#3498db',
    padding: 6,
    borderRadius: 4,
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  botaoPequenoTexto: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  carrinhoVazio: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  carrinhoVazioTexto: {
    fontSize: 18,
    color: '#95a5a6',
    fontWeight: 'bold',
  },
  carrinhoVazioSubtitulo: {
    fontSize: 13,
    color: '#bdc3c7',
    marginTop: 8,
    textAlign: 'center',
  },
  itemCarrinho: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#ecf0f1',
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    marginBottom: 8,
  },
  itemCarrinhoNome: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  itemCarrinhoPreco: {
    fontSize: 14,
    color: '#e74c3c',
    fontWeight: 'bold',
  },
  itemCarrinhoDetalhes: {
    fontSize: 13,
    color: '#7f8c8d',
    marginTop: 2,
  },
  botaoRemover: {
    backgroundColor: '#e74c3c',
    padding: 6,
    borderRadius: 4,
    marginLeft: 10,
  },
  botaoRemoverTexto: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  resumoVenda: {
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 2,
    borderTopColor: '#ecf0f1',
  },
  totalTexto: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#27ae60',
    textAlign: 'center',
    marginBottom: 12,
  },
  botaoFinalizar: {
    backgroundColor: '#27ae60',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  botaoFinalizarTexto: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  vendaItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#ecf0f1',
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    marginBottom: 8,
  },
  vendaData: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  vendaTotal: {
    fontSize: 16,
    color: '#27ae60',
    fontWeight: 'bold',
    marginTop: 3,
  },
  vendaItens: {
    fontSize: 13,
    color: '#7f8c8d',
    marginTop: 3,
  },
  clienteItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#ecf0f1',
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    marginBottom: 8,
  },
  clienteNome: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  clienteEndereco: {
    fontSize: 13,
    color: '#7f8c8d',
    marginTop: 2,
  },
  clienteTelefone: {
    fontSize: 12,
    color: '#3498db',
    marginTop: 2,
  },
  clienteVisitas: {
    fontSize: 11,
    color: '#e74c3c',
    marginTop: 2,
    fontWeight: 'bold',
  },
  botoesCliente: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  botaoVisita: {
    backgroundColor: '#27ae60',
    padding: 8,
    borderRadius: 4,
    flex: 1,
    marginRight: 4,
    alignItems: 'center',
  },
  botaoVisitaTexto: {
    color: 'white',
    fontSize: 11,
    fontWeight: 'bold',
  },
  // Remover estilos do mapa simulado
  footer: {
    textAlign: 'center',
    color: '#27ae60',
    padding: 8,
    fontSize: 11,
    fontWeight: 'bold',
    backgroundColor: '#ecf0f1',
  },
});

