import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Alert, ScrollView, Modal, FlatList } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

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
  PROMESSA: 'a_prazo',
  RECUSADO: 'recusado',
  VISITA: 'visita',
  DEGUSTACAO: 'degustacao'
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
    
    if (statusVisita === STATUS_VISITA.VENDA || statusVisita === STATUS_VISITA.PROMESSA) {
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
    
    const novoCliente = {
      id: Date.now(),
      nome,
      endereco,
      telefone: telefone || '',
      email: email || '',
      latitude: -23.5505 + (Math.random() * 0.1 - 0.05),
      longitude: -46.6333 + (Math.random() * 0.1 - 0.05),
      status: STATUS_CLIENTE.A_RECEBER,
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

const atualizarCliente = async (clienteId, novosDados) => {
  try {
    const clientesStr = await AsyncStorage.getItem(CHAVES.CLIENTES);
    const clientes = JSON.parse(clientesStr) || [];
    
    const clientesAtualizados = clientes.map(cliente => 
      cliente.id === clienteId 
        ? { ...cliente, ...novosDados }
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

// ========== FUNÇÃO PARA GERAR RECIBO ==========
const gerarReciboVenda = async (venda, cliente, itens) => {
  try {
    const formatarData = (dataString) => {
      try {
        if (!dataString) {
          return new Date().toLocaleDateString('pt-BR', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
          });
        }

        if (dataString instanceof Date) {
          return dataString.toLocaleDateString('pt-BR', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
          });
        }

        if (dataString.includes('T') && dataString.includes('Z')) {
          const data = new Date(dataString);
          if (!isNaN(data.getTime())) {
            return data.toLocaleDateString('pt-BR', {
              day: '2-digit', month: '2-digit', year: 'numeric',
              hour: '2-digit', minute: '2-digit'
            });
          }
        }

        const partesBR = dataString.match(/(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2}):(\d{2})/);
        if (partesBR) {
          const [_, dia, mes, ano, hora, minuto, segundo] = partesBR;
          const data = new Date(ano, mes - 1, dia, hora, minuto, segundo);
          return data.toLocaleDateString('pt-BR', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
          });
        }

        const partesData = dataString.match(/(\d{2})\/(\d{2})\/(\d{4})/);
        if (partesData) {
          const [_, dia, mes, ano] = partesData;
          const data = new Date(ano, mes - 1, dia);
          return data.toLocaleDateString('pt-BR', {
            day: '2-digit', month: '2-digit', year: 'numeric'
          });
        }

        if (!isNaN(parseInt(dataString))) {
          const data = new Date(parseInt(dataString));
          return data.toLocaleDateString('pt-BR', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
          });
        }

        return new Date().toLocaleDateString('pt-BR', {
          day: '2-digit', month: '2-digit', year: 'numeric',
          hour: '2-digit', minute: '2-digit'
        });

      } catch (error) {
        return new Date().toLocaleDateString('pt-BR', {
          day: '2-digit', month: '2-digit', year: 'numeric',
          hour: '2-digit', minute: '2-digit'
        });
      }
    };

    const total = itens.reduce((acc, item) => acc + (item.preco * item.quantidade), 0);
    
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { 
              font-family: 'Helvetica', 'Arial', sans-serif; 
              padding: 30px; 
              max-width: 800px; 
              margin: 0 auto; 
              background: #f5f5f5;
            }
            .recibo {
              background: white;
              border-radius: 12px;
              box-shadow: 0 4px 12px rgba(0,0,0,0.1);
              padding: 40px;
            }
            .header {
              text-align: center;
              margin-bottom: 30px;
              border-bottom: 3px solid #27ae60;
              padding-bottom: 20px;
            }
            .header h1 {
              color: #2c3e50;
              font-size: 28px;
              margin-bottom: 5px;
            }
            .header p {
              color: #7f8c8d;
              font-size: 14px;
            }
            .info-box {
              background: #f8f9fa;
              border-left: 6px solid #3498db;
              padding: 20px;
              border-radius: 8px;
              margin-bottom: 30px;
            }
            .info-row {
              display: flex;
              justify-content: space-between;
              margin-bottom: 10px;
            }
            .info-label {
              font-weight: bold;
              color: #34495e;
              width: 100px;
            }
            .info-value {
              color: #2c3e50;
              flex: 1;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin: 25px 0;
              font-size: 14px;
            }
            th {
              background: #34495e;
              color: white;
              padding: 12px;
              text-align: left;
            }
            td {
              padding: 12px;
              border-bottom: 1px solid #ecf0f1;
            }
            tr:last-child td {
              border-bottom: none;
            }
            .total-box {
              background: #27ae60;
              color: white;
              padding: 20px;
              border-radius: 8px;
              display: flex;
              justify-content: space-between;
              align-items: center;
              font-size: 18px;
              margin-top: 20px;
            }
            .total-label {
              font-weight: bold;
            }
            .total-value {
              font-size: 24px;
              font-weight: bold;
            }
            .footer {
              margin-top: 40px;
              text-align: center;
              color: #95a5a6;
              font-size: 12px;
              border-top: 1px solid #ecf0f1;
              padding-top: 20px;
            }
            .status-badge {
              display: inline-block;
              padding: 6px 12px;
              border-radius: 20px;
              font-size: 12px;
              font-weight: bold;
              color: white;
              background: ${venda.statusVisita === STATUS_VISITA.VENDA ? '#27ae60' : 
                         venda.statusVisita === STATUS_VISITA.PROMESSA ? '#f39c12' : 
                         venda.statusVisita === STATUS_VISITA.DEGUSTACAO ? '#9b59b6' : 
                         '#3498db'};
            }
          </style>
        </head>
        <body>
          <div class="recibo">
            <div class="header">
              <h1>💰 RECIBO DE VENDA</h1>
              <p>APP VENDAS OFFLINE • Documento comprobatório</p>
            </div>
            
            <div class="info-box">
              <div class="info-row">
                <span class="info-label">Cliente:</span>
                <span class="info-value">${cliente?.nome || 'Cliente não informado'}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Endereço:</span>
                <span class="info-value">${cliente?.endereco || 'Não informado'}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Contato:</span>
                <span class="info-value">${cliente?.telefone || 'Não informado'}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Data:</span>
                <span class="info-value">${formatarData(venda.data)}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Status:</span>
                <span class="info-value">
                  <span class="status-badge">
                    ${venda.statusVisita === STATUS_VISITA.VENDA ? 'PAGO' : 
                      venda.statusVisita === STATUS_VISITA.PROMESSA ? 'A PRAZO' : 
                      venda.statusVisita === STATUS_VISITA.RECUSADO ? 'RECUSADO' :
                      venda.statusVisita === STATUS_VISITA.DEGUSTACAO ? 'DEGUSTAÇÃO' :
                      'VISITA'}
                  </span>
                </span>
              </div>
              ${venda.observacoes ? `
              <div class="info-row">
                <span class="info-label">Obs:</span>
                <span class="info-value">${venda.observacoes}</span>
              </div>
              ` : ''}
            </div>

            <h3 style="color: #2c3e50; margin-bottom: 15px;">📦 Itens da Venda</h3>
            
            <table>
              <thead>
                <tr>
                  <th>Produto</th>
                  <th>Qtd</th>
                  <th>Preço Unit.</th>
                  <th>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                ${itens.map(item => `
                  <tr>
                    <td>${item.nome || 'Produto'}</td>
                    <td>${item.quantidade || 0}</td>
                    <td>R$ ${(item.preco || 0).toFixed(2)}</td>
                    <td>R$ ${((item.quantidade || 0) * (item.preco || 0)).toFixed(2)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>

            <div class="total-box">
              <span class="total-label">TOTAL A PAGAR</span>
              <span class="total-value">R$ ${total.toFixed(2)}</span>
            </div>

            <div class="footer">
              <p>APP VENDAS OFFLINE • Obrigado pela preferência!</p>
              <p style="margin-top: 10px;">Gerado em ${new Date().toLocaleDateString('pt-BR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}</p>
            </div>
          </div>
        </body>
      </html>
    `;

    const { uri } = await Print.printToFileAsync({
      html,
      base64: false,
      width: 612,
      height: 792
    });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Compartilhar Recibo',
        UTI: '.pdf'
      });
    } else {
      Alert.alert('✅ PDF gerado', `Arquivo salvo em: ${uri}`);
    }
  } catch (error) {
    console.error('Erro ao gerar recibo:', error);
    Alert.alert('❌ Erro', 'Não foi possível gerar o recibo');
  }
};

// ========== COMPONENTE PRINCIPAL ==========
function App() {
  const [produtosLista, setProdutosLista] = useState([]);
  const [clientesLista, setClientesLista] = useState([]);
  const [clientesPagos, setClientesPagos] = useState([]);
  const [clientesAReceber, setClientesAReceber] = useState([]);
  const [clientesExcluidos, setClientesExcluidos] = useState([]);
  const [vendasLista, setVendasLista] = useState([]);
  const [rotasLista, setRotasLista] = useState([]);
  
  const [nomeProduto, setNomeProduto] = useState('');
  const [precoProduto, setPrecoProduto] = useState('');
  const [estoqueProduto, setEstoqueProduto] = useState('');
  
  const [clienteNome, setClienteNome] = useState('');
  const [clienteEndereco, setClienteEndereco] = useState('');
  const [clienteTelefone, setClienteTelefone] = useState('');
  const [clienteEmail, setClienteEmail] = useState('');
  
  const [carrinho, setCarrinho] = useState([]);
  const [clienteSelecionado, setClienteSelecionado] = useState(null);
  const [statusVisitaSelecionado, setStatusVisitaSelecionado] = useState(STATUS_VISITA.VENDA);
  const [observacoesVisita, setObservacoesVisita] = useState('');
  
  const [telaAtiva, setTelaAtiva] = useState('produtos');
  const [modalClienteVisible, setModalClienteVisible] = useState(false);
  const [modalStatusVisible, setModalStatusVisible] = useState(false);
  const [modalRotaVisible, setModalRotaVisible] = useState(false);
  const [nomeRota, setNomeRota] = useState('');
  const [clientesSelecionadosRota, setClientesSelecionadosRota] = useState([]);
  
  const [modalEditVisible, setModalEditVisible] = useState(false);
  const [produtoEditando, setProdutoEditando] = useState(null);
  const [novoEstoqueInput, setNovoEstoqueInput] = useState('');
  const [novoPrecoInput, setNovoPrecoInput] = useState('');
  
  const [filtroData, setFiltroData] = useState('todos');
  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [modalFiltroVisible, setModalFiltroVisible] = useState(false);
  
  const [modalEditClienteVisible, setModalEditClienteVisible] = useState(false);
  const [clienteEditando, setClienteEditando] = useState(null);
  const [clienteNomeEdit, setClienteNomeEdit] = useState('');
  const [clienteEnderecoEdit, setClienteEnderecoEdit] = useState('');
  const [clienteTelefoneEdit, setClienteTelefoneEdit] = useState('');
  const [clienteEmailEdit, setClienteEmailEdit] = useState('');
  
  const [buscaCliente, setBuscaCliente] = useState('');
  const [buscaClienteModal, setBuscaClienteModal] = useState('');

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

  const handleAddProduto = async () => {
    if (!nomeProduto || !precoProduto) {
      Alert.alert('⚠️ Atenção', 'Digite nome e preço');
      return;
    }

    try {
      const produtosStr = await AsyncStorage.getItem(CHAVES.PRODUTOS);
      const produtos = JSON.parse(produtosStr) || [];
      
      const precoNumerico = parseFloat(precoProduto) || 0;
      const quantidadeNumerica = parseInt(estoqueProduto) || 0;
      
      const novoProduto = {
        id: Date.now(),
        nome: nomeProduto,
        preco: precoNumerico,
        estoque: quantidadeNumerica,
        dataCadastro: new Date().toISOString()
      };
      
      produtos.push(novoProduto);
      await AsyncStorage.setItem(CHAVES.PRODUTOS, JSON.stringify(produtos));
      setProdutosLista(produtos);
      
      Alert.alert('✅ Sucesso', 'Produto cadastrado!');
      
      setNomeProduto('');
      setPrecoProduto('');
      setEstoqueProduto('');
      
    } catch (error) {
      Alert.alert('❌ Erro', 'Não foi possível salvar');
    }
  };

  const handleEditProduto = (produto) => {
    setProdutoEditando(produto);
    setNovoEstoqueInput(String(produto.estoque || 0));
    setNovoPrecoInput(String(produto.preco || 0));
    setModalEditVisible(true);
  };

  const confirmarEdicao = async () => {
    if (!produtoEditando) return;

    try {
      const quantidade = parseInt(novoEstoqueInput);
      const preco = parseFloat(novoPrecoInput);
      
      if (isNaN(quantidade) || quantidade < 0) {
        Alert.alert('❌ Erro', 'Digite uma quantidade válida');
        return;
      }
      
      if (isNaN(preco) || preco < 0) {
        Alert.alert('❌ Erro', 'Digite um preço válido');
        return;
      }

      const produtosStr = await AsyncStorage.getItem(CHAVES.PRODUTOS);
      let produtos = JSON.parse(produtosStr) || [];
      
      const produtosAtualizados = produtos.map(p => 
        p.id === produtoEditando.id 
          ? { ...p, estoque: quantidade, preco: preco }
          : p
      );
      
      await AsyncStorage.setItem(CHAVES.PRODUTOS, JSON.stringify(produtosAtualizados));
      setProdutosLista(produtosAtualizados);
      Alert.alert('✅ Sucesso', 'Produto atualizado!');
      setModalEditVisible(false);
      setProdutoEditando(null);
    } catch (error) {
      Alert.alert('❌ Erro', 'Não foi possível atualizar');
    }
  };

  const handleExcluirProduto = (produtoId, produtoNome) => {
    Alert.alert(
      '⚠️ Confirmar exclusão',
      `Tem certeza que deseja excluir "${produtoNome}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              const produtosStr = await AsyncStorage.getItem(CHAVES.PRODUTOS);
              let produtos = JSON.parse(produtosStr) || [];
              
              const produtosAtualizados = produtos.filter(p => p.id !== produtoId);
              
              await AsyncStorage.setItem(CHAVES.PRODUTOS, JSON.stringify(produtosAtualizados));
              setProdutosLista(produtosAtualizados);
              Alert.alert('✅ Sucesso', 'Produto excluído!');
            } catch (error) {
              Alert.alert('❌ Erro', 'Não foi possível excluir');
            }
          }
        }
      ]
    );
  };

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

  // ========== EDIÇÃO DE CLIENTE ==========
  const handleEditCliente = (cliente) => {
    setClienteEditando(cliente);
    setClienteNomeEdit(cliente.nome);
    setClienteEnderecoEdit(cliente.endereco);
    setClienteTelefoneEdit(cliente.telefone || '');
    setClienteEmailEdit(cliente.email || '');
    setModalEditClienteVisible(true);
  };

  const confirmarEdicaoCliente = async () => {
    if (!clienteEditando) return;

    if (!clienteNomeEdit || !clienteEnderecoEdit) {
      Alert.alert('⚠️ Atenção', 'Nome e endereço são obrigatórios');
      return;
    }

    try {
      const novosDados = {
        nome: clienteNomeEdit,
        endereco: clienteEnderecoEdit,
        telefone: clienteTelefoneEdit || '',
        email: clienteEmailEdit || ''
      };

      const sucesso = await atualizarCliente(clienteEditando.id, novosDados);
      
      if (sucesso) {
        Alert.alert('✅ Sucesso', 'Cliente atualizado!');
        setModalEditClienteVisible(false);
        setClienteEditando(null);
        await loadClientes();
        
        if (clienteSelecionado?.id === clienteEditando.id) {
          setClienteSelecionado({ ...clienteSelecionado, ...novosDados });
        }
      } else {
        Alert.alert('❌ Erro', 'Não foi possível atualizar o cliente');
      }
    } catch (error) {
      Alert.alert('❌ Erro', 'Não foi possível atualizar o cliente');
    }
  };

  // ========== FUNÇÕES DE FILTRO ==========
  const filtrarClientes = (clientes, termo) => {
    if (!termo.trim()) return clientes;
    
    const termoLower = termo.toLowerCase().trim();
    return clientes.filter(cliente => 
      cliente.nome.toLowerCase().includes(termoLower) ||
      cliente.endereco.toLowerCase().includes(termoLower) ||
      (cliente.telefone && cliente.telefone.toLowerCase().includes(termoLower)) ||
      (cliente.email && cliente.email.toLowerCase().includes(termoLower))
    );
  };

  const getClientesFiltrados = (clientes) => {
    return filtrarClientes(clientes, buscaCliente);
  };

  const getClientesModalFiltrados = () => {
    return filtrarClientes(
      clientesLista.filter(c => c.status !== STATUS_CLIENTE.EXCLUIDO),
      buscaClienteModal
    );
  };

  const adicionarAoCarrinho = (produto) => {
    const quantidadeNoCarrinho = carrinho
      .filter(item => item.id === produto.id)
      .reduce((total, item) => total + item.quantidade, 0);
    
    const estoqueDisponivel = produto.estoque || 0;
    const quantidadeSolicitada = quantidadeNoCarrinho + 1;
    
    if (quantidadeSolicitada > estoqueDisponivel) {
      Alert.alert('⚠️ Estoque insuficiente', 
        `Produto: ${produto.nome}\nEstoque: ${estoqueDisponivel}\nSolicitado: ${quantidadeSolicitada}`);
      return;
    }
    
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

    const itemNoCarrinho = carrinho.find(item => item.id === produtoId);
    const produtoNoEstoque = produtosLista.find(p => p.id === produtoId);

    if (!itemNoCarrinho || !produtoNoEstoque) return;

    const quantidadeTotalSolicitada = carrinho
      .filter(item => item.id === produtoId)
      .reduce((total, item) => {
        return total + (item.id === produtoId ? novaQuantidade : item.quantidade);
      }, 0);

    const estoqueDisponivel = produtoNoEstoque.estoque || 0;

    if (quantidadeTotalSolicitada > estoqueDisponivel) {
      Alert.alert(
        '⚠️ Estoque insuficiente',
        `Produto: ${produtoNoEstoque.nome}\n` +
        `Estoque disponível: ${estoqueDisponivel} unidade(s)\n` +
        `Solicitado: ${quantidadeTotalSolicitada} unidade(s)`
      );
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
    return carrinho.reduce((total, item) => total + (item.preco * item.quantidade), 0);
  };

  // ========== FINALIZAR VENDA/VISITA/RECUSA/DEGUSTAÇÃO ==========
  const finalizarVenda = async () => {
    if (!clienteSelecionado) {
      Alert.alert('⚠️ Atenção', 'Selecione um cliente');
      return;
    }

    // Verificar se precisa de produtos no carrinho
    const precisaCarrinho = statusVisitaSelecionado === STATUS_VISITA.VENDA || 
                            statusVisitaSelecionado === STATUS_VISITA.PROMESSA ||
                            statusVisitaSelecionado === STATUS_VISITA.DEGUSTACAO;

    if (precisaCarrinho) {
      if (carrinho.length === 0) {
        Alert.alert('⚠️ Atenção', 'Adicione produtos ao carrinho');
        return;
      }

      // Validar estoque apenas para VENDA
      if (statusVisitaSelecionado === STATUS_VISITA.VENDA) {
        for (const item of carrinho) {
          const produtoOriginal = produtosLista.find(p => p.id === item.id);
          if (!produtoOriginal) continue;
          
          const estoqueAtual = produtoOriginal.estoque || 0;
          if (item.quantidade > estoqueAtual) {
            Alert.alert('❌ Erro no estoque', 
              `Produto: ${item.nome}\nEstoque: ${estoqueAtual}\nSolicitado: ${item.quantidade}\n\nAtualize o carrinho.`);
            return;
          }
        }
      }
    }

    try {
      let total = 0;
      let mensagem = '';

      if (statusVisitaSelecionado === STATUS_VISITA.VENDA) {
        total = calcularTotal();
        
        await addVenda(carrinho, total, clienteSelecionado.id, statusVisitaSelecionado);
        
        // Atualizar estoque
        const produtosStr = await AsyncStorage.getItem(CHAVES.PRODUTOS);
        let produtos = JSON.parse(produtosStr) || [];
        
        for (const item of carrinho) {
          produtos = produtos.map(p => {
            if (p.id === item.id) {
              return {
                ...p,
                estoque: (p.estoque || 0) - item.quantidade
              };
            }
            return p;
          });
        }
        
        await AsyncStorage.setItem(CHAVES.PRODUTOS, JSON.stringify(produtos));
        setProdutosLista(produtos);
        
        mensagem = `✅ Venda realizada! Total: R$ ${total.toFixed(2)}`;
        
      } else if (statusVisitaSelecionado === STATUS_VISITA.PROMESSA) {
        total = calcularTotal();
        await addVenda(carrinho, total, clienteSelecionado.id, statusVisitaSelecionado);
        mensagem = `💰 Compra a prazo registrada! Total: R$ ${total.toFixed(2)}`;
        
      } else if (statusVisitaSelecionado === STATUS_VISITA.DEGUSTACAO) {
        total = calcularTotal();
        await addVenda(carrinho, total, clienteSelecionado.id, statusVisitaSelecionado);
        mensagem = `🍷 Degustação registrada! Total: R$ ${total.toFixed(2)}`;
        
      } else {
        // VISITA ou RECUSADO - registra APENAS a visita, sem produtos
        const visita = {
          id: Date.now(),
          data: new Date().toLocaleString(),
          clienteId: clienteSelecionado.id,
          clienteNome: clienteSelecionado.nome,
          statusVisita: statusVisitaSelecionado,
          observacoes: observacoesVisita,
          itens: [],
          total: 0,
          timestamp: new Date().toISOString()
        };

        const historicoAtual = await AsyncStorage.getItem(CHAVES.VENDAS);
        const historico = historicoAtual ? JSON.parse(historicoAtual) : [];
        historico.push(visita);
        await AsyncStorage.setItem(CHAVES.VENDAS, JSON.stringify(historico));
        setVendasLista(historico);
        
        await registrarVisita(clienteSelecionado.id, statusVisitaSelecionado, observacoesVisita);
        
        mensagem = statusVisitaSelecionado === STATUS_VISITA.VISITA 
          ? '✅ Visita registrada com sucesso'
          : '✅ Recusa de compra registrada';
      }

      Alert.alert('Sucesso', mensagem);
      
      setCarrinho([]);
      setClienteSelecionado(null);
      setStatusVisitaSelecionado(STATUS_VISITA.VENDA);
      setObservacoesVisita('');
      
      await loadVendas();
      await loadClientes();
      setTelaAtiva('historico');
      
    } catch (error) {
      console.error(error);
      Alert.alert('❌ Erro', 'Não foi possível registrar');
    }
  };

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

  // ========== FILTRO DE HISTÓRICO (DATA + TIPO) ==========
  const getHistoricoFiltrado = () => {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    
    const ontem = new Date(hoje);
    ontem.setDate(ontem.getDate() - 1);
    
    const seteDiasAtras = new Date(hoje);
    seteDiasAtras.setDate(seteDiasAtras.getDate() - 7);
    
    const trintaDiasAtras = new Date(hoje);
    trintaDiasAtras.setDate(trintaDiasAtras.getDate() - 30);
    
    const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    const fimMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0);

    return vendasLista.filter(venda => {
      // Filtrar por TIPO
      if (filtroTipo !== 'todos' && venda.statusVisita !== filtroTipo) {
        return false;
      }

      // Filtrar por DATA
      let dataVenda;
      try {
        if (venda.timestamp) {
          dataVenda = new Date(venda.timestamp);
        } else {
          const partes = venda.data.split(/[\/\s:]/);
          if (partes.length >= 3) {
            dataVenda = new Date(partes[2], partes[1] - 1, partes[0], 
                                partes[3] || 0, partes[4] || 0, partes[5] || 0);
          } else {
            dataVenda = new Date(venda.data);
          }
        }
      } catch {
        return false;
      }

      if (isNaN(dataVenda.getTime())) return false;
      
      dataVenda.setHours(0, 0, 0, 0);

      switch(filtroData) {
        case 'hoje':
          return dataVenda.getTime() === hoje.getTime();
        case 'ontem':
          return dataVenda.getTime() === ontem.getTime();
        case '7dias':
          return dataVenda >= seteDiasAtras;
        case '30dias':
          return dataVenda >= trintaDiasAtras;
        case 'mes':
          return dataVenda >= inicioMes && dataVenda <= fimMes;
        case 'personalizado':
          if (dataInicio && dataFim) {
            const inicio = new Date(dataInicio.split('/').reverse().join('-'));
            const fim = new Date(dataFim.split('/').reverse().join('-'));
            fim.setHours(23, 59, 59, 999);
            return dataVenda >= inicio && dataVenda <= fim;
          }
          return true;
        default:
          return true;
      }
    }).sort((a, b) => {
      const dataA = a.timestamp ? new Date(a.timestamp) : new Date(a.data.split('/').reverse().join('-'));
      const dataB = b.timestamp ? new Date(b.timestamp) : new Date(b.data.split('/').reverse().join('-'));
      return dataB - dataA;
    });
  };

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
                <View style={styles.produtoHeader}>
                  <Text style={styles.produtoNome}>📦 {item.nome}</Text>
                  <View style={styles.produtoAcoes}>
                    <TouchableOpacity 
                      style={styles.botaoEditar}
                      onPress={() => handleEditProduto(item)}
                    >
                      <Text style={styles.botaoEditarTexto}>✏️</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.botaoExcluir}
                      onPress={() => handleExcluirProduto(item.id, item.nome)}
                    >
                      <Text style={styles.botaoExcluirTexto}>🗑️</Text>
                    </TouchableOpacity>
                  </View>
                </View>
                <Text style={styles.produtoPreco}>💰 R$ {item.preco.toFixed(2)}</Text>
                <Text style={styles.produtoEstoque}>📊 Estoque: {item.estoque}</Text>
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
        
        <Text style={[styles.label, {marginTop: 15}]}>STATUS DA VISITA</Text>
        <TouchableOpacity 
          style={styles.botaoStatusVisita}
          onPress={() => setModalStatusVisible(true)}
        >
          <Text style={styles.botaoStatusVisitaTexto}>
            {statusVisitaSelecionado === STATUS_VISITA.VENDA && '💰 VENDA REALIZADA'}
            {statusVisitaSelecionado === STATUS_VISITA.PROMESSA && '💰 COMPRA A PRAZO'}
            {statusVisitaSelecionado === STATUS_VISITA.RECUSADO && '❌ RECUSOU COMPRAR'}
            {statusVisitaSelecionado === STATUS_VISITA.VISITA && '📝 VISITA SIMPLES'}
            {statusVisitaSelecionado === STATUS_VISITA.DEGUSTACAO && '🍷 DEGUSTAÇÃO'}
          </Text>
        </TouchableOpacity>
        
        <TextInput
          style={[styles.input, {marginTop: 10}]}
          placeholder="Observações (opcional)"
          value={observacoesVisita}
          onChangeText={setObservacoesVisita}
          multiline
        />
      </View>

      <View style={styles.lista}>
        <Text style={styles.label}>📦 SELECIONE OS PRODUTOS</Text>
        <Text style={styles.avisoInfo}>
          {statusVisitaSelecionado === STATUS_VISITA.VENDA || statusVisitaSelecionado === STATUS_VISITA.PROMESSA || statusVisitaSelecionado === STATUS_VISITA.DEGUSTACAO
            ? '✅ Adicione produtos ao carrinho' 
            : 'ℹ️ Produtos não são necessários para esta operação'}
        </Text>
        
        {produtosLista.length === 0 ? (
          <Text style={styles.empty}>Nenhum produto cadastrado</Text>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.produtosScroll}>
            {produtosLista.map((item) => (
              <View key={item.id.toString()} style={styles.produtoCard}>
                <Text style={styles.produtoCardNome}>{item.nome}</Text>
                <Text style={styles.produtoCardPreco}>R$ {item.preco.toFixed(2)}</Text>
                <Text style={styles.produtoCardEstoque}>Estoque: {item.estoque}</Text>
                <TouchableOpacity 
                  style={[
                    styles.produtoCardBotao,
                    (statusVisitaSelecionado !== STATUS_VISITA.VENDA && 
                     statusVisitaSelecionado !== STATUS_VISITA.PROMESSA &&
                     statusVisitaSelecionado !== STATUS_VISITA.DEGUSTACAO) && 
                    styles.produtoCardBotaoDisabled
                  ]}
                  onPress={() => adicionarAoCarrinho(item)}
                  disabled={statusVisitaSelecionado !== STATUS_VISITA.VENDA && 
                           statusVisitaSelecionado !== STATUS_VISITA.PROMESSA &&
                           statusVisitaSelecionado !== STATUS_VISITA.DEGUSTACAO}
                >
                  <Text style={styles.produtoCardBotaoTexto}>➕ Adicionar</Text>
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        )}
      </View>

      <View style={styles.lista}>
        <Text style={styles.label}>CARRINHO ({carrinho.length})</Text>
        
        {carrinho.length === 0 ? (
          <View style={styles.carrinhoVazio}>
            <Text style={styles.carrinhoVazioTexto}>Carrinho vazio</Text>
            <Text style={styles.carrinhoVazioSubtitulo}>
              {statusVisitaSelecionado === STATUS_VISITA.VENDA || statusVisitaSelecionado === STATUS_VISITA.PROMESSA || statusVisitaSelecionado === STATUS_VISITA.DEGUSTACAO
                ? 'Adicione produtos acima'
                : 'Carrinho não é utilizado para esta operação'}
            </Text>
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
          </ScrollView>
        )}

        <View style={styles.resumoVenda}>
          {(statusVisitaSelecionado === STATUS_VISITA.VENDA || statusVisitaSelecionado === STATUS_VISITA.PROMESSA || statusVisitaSelecionado === STATUS_VISITA.DEGUSTACAO) && (
            <Text style={styles.totalTexto}>TOTAL: R$ {calcularTotal().toFixed(2)}</Text>
          )}
          
          <TouchableOpacity 
            style={[
              styles.botaoFinalizar,
              {backgroundColor: 
                statusVisitaSelecionado === STATUS_VISITA.VENDA ? '#27ae60' :
                statusVisitaSelecionado === STATUS_VISITA.PROMESSA ? '#f39c12' :
                statusVisitaSelecionado === STATUS_VISITA.RECUSADO ? '#e74c3c' :
                statusVisitaSelecionado === STATUS_VISITA.DEGUSTACAO ? '#9b59b6' :
                '#3498db'
              }
            ]} 
            onPress={finalizarVenda}
          >
            <Text style={styles.botaoFinalizarTexto}>
              {statusVisitaSelecionado === STATUS_VISITA.VENDA && '✅ FINALIZAR VENDA'}
              {statusVisitaSelecionado === STATUS_VISITA.PROMESSA && '💰 REGISTRAR COMPRA A PRAZO'}
              {statusVisitaSelecionado === STATUS_VISITA.RECUSADO && '📝 REGISTRAR RECUSA'}
              {statusVisitaSelecionado === STATUS_VISITA.VISITA && '📋 REGISTRAR VISITA'}
              {statusVisitaSelecionado === STATUS_VISITA.DEGUSTACAO && '🍷 REGISTRAR DEGUSTAÇÃO'}
            </Text>
          </TouchableOpacity>
          
          {!clienteSelecionado && (
            <Text style={styles.avisoTexto}>Selecione um cliente para continuar</Text>
          )}

          {statusVisitaSelecionado === STATUS_VISITA.VISITA && (
            <Text style={styles.avisoInfo}>
              📌 Visita simples: será registrada no histórico sem alterar estoque.
            </Text>
          )}

          {statusVisitaSelecionado === STATUS_VISITA.RECUSADO && (
            <Text style={styles.avisoInfo}>
              📌 Recusa: será registrada no histórico sem alterar estoque.
            </Text>
          )}

          {statusVisitaSelecionado === STATUS_VISITA.DEGUSTACAO && (
            <Text style={styles.avisoInfo}>
              🍷 Degustação: registra produtos, NÃO altera estoque, NÃO altera status do cliente.
            </Text>
          )}

          {statusVisitaSelecionado === STATUS_VISITA.PROMESSA && (
            <Text style={styles.avisoInfo}>
              📌 Compra a prazo: registra venda, cliente fica com status "A Receber".
            </Text>
          )}
        </View>
      </View>
      
      {/* ========== MODAL DE SELEÇÃO DE CLIENTE COM BUSCA ========== */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalClienteVisible}
        onRequestClose={() => {
          setModalClienteVisible(false);
          setBuscaClienteModal('');
        }}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Selecione um Cliente</Text>
            
            {/* Campo de busca no modal */}
            <View style={styles.buscaContainer}>
              <TextInput
                style={styles.buscaInput}
                placeholder="🔍 Buscar cliente..."
                value={buscaClienteModal}
                onChangeText={setBuscaClienteModal}
                placeholderTextColor="#95a5a6"
              />
              {buscaClienteModal !== '' && (
                <TouchableOpacity 
                  style={styles.buscaLimpar}
                  onPress={() => setBuscaClienteModal('')}
                >
                  <Text style={styles.buscaLimparTexto}>✕</Text>
                </TouchableOpacity>
              )}
            </View>
            
            <ScrollView style={styles.modalScroll}>
              {getClientesModalFiltrados().length === 0 ? (
                <Text style={styles.empty}>Nenhum cliente encontrado</Text>
              ) : (
                getClientesModalFiltrados().map((cliente) => (
                  <TouchableOpacity
                    key={cliente.id.toString()}
                    style={[
                      styles.clienteItemModal,
                      clienteSelecionado?.id === cliente.id && styles.clienteItemSelecionado
                    ]}
                    onPress={() => {
                      setClienteSelecionado(cliente);
                      setModalClienteVisible(false);
                      setBuscaClienteModal('');
                    }}
                  >
                    <Text style={styles.clienteNomeModal}>👤 {cliente.nome}</Text>
                    <Text style={styles.clienteEnderecoModal}>🏠 {cliente.endereco}</Text>
                    {cliente.telefone ? <Text style={styles.clienteTelefoneModal}>📞 {cliente.telefone}</Text> : null}
                    <Text style={styles.clienteStatusModal}>
                      Status: {cliente.status === STATUS_CLIENTE.PAGO ? '✅ Pago' : '⏳ A Receber'}
                    </Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
            
            <TouchableOpacity
              style={styles.modalFechar}
              onPress={() => {
                setModalClienteVisible(false);
                setBuscaClienteModal('');
              }}
            >
              <Text style={styles.modalFecharTexto}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      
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
              <Text style={styles.botaoStatusOpcaoTexto}>💰 COMPRA A PRAZO</Text>
              <Text style={styles.botaoStatusOpcaoDesc}>Cliente pagará depois</Text>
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
              style={[styles.botaoStatusOpcao, {backgroundColor: '#9b59b6'}]}
              onPress={() => {
                setStatusVisitaSelecionado(STATUS_VISITA.DEGUSTACAO);
                setModalStatusVisible(false);
              }}
            >
              <Text style={styles.botaoStatusOpcaoTexto}>🍷 DEGUSTAÇÃO</Text>
              <Text style={styles.botaoStatusOpcaoDesc}>Cliente experimentou produtos</Text>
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

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalEditVisible}
        onRequestClose={() => {
          setModalEditVisible(false);
          setProdutoEditando(null);
        }}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>✏️ EDITAR PRODUTO</Text>
            
            {produtoEditando && (
              <>
                <Text style={styles.modalSubtitulo}>Produto: {produtoEditando.nome}</Text>
                
                <Text style={styles.label}>Novo preço (R$):</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Digite o novo preço"
                  value={novoPrecoInput}
                  onChangeText={setNovoPrecoInput}
                  keyboardType="numeric"
                />
                
                <Text style={styles.label}>Nova quantidade em estoque:</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Digite a quantidade"
                  value={novoEstoqueInput}
                  onChangeText={setNovoEstoqueInput}
                  keyboardType="numeric"
                />
                
                <View style={styles.modalBotoes}>
                  <TouchableOpacity 
                    style={[styles.modalBotao, styles.modalBotaoCancelar]} 
                    onPress={() => {
                      setModalEditVisible(false);
                      setProdutoEditando(null);
                    }}
                  >
                    <Text style={styles.modalBotaoTexto}>Cancelar</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={[styles.modalBotao, styles.modalBotaoConfirmar]} 
                    onPress={confirmarEdicao}
                  >
                    <Text style={styles.modalBotaoTexto}>Salvar</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalEditClienteVisible}
        onRequestClose={() => {
          setModalEditClienteVisible(false);
          setClienteEditando(null);
        }}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>✏️ EDITAR CLIENTE</Text>
            
            {clienteEditando && (
              <>
                <Text style={styles.modalSubtitulo}>Editando: {clienteEditando.nome}</Text>
                
                <Text style={styles.label}>Nome *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Nome completo"
                  value={clienteNomeEdit}
                  onChangeText={setClienteNomeEdit}
                />
                
                <Text style={styles.label}>Endereço *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Endereço"
                  value={clienteEnderecoEdit}
                  onChangeText={setClienteEnderecoEdit}
                />
                
                <Text style={styles.label}>Telefone</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Telefone (opcional)"
                  value={clienteTelefoneEdit}
                  onChangeText={setClienteTelefoneEdit}
                  keyboardType="phone-pad"
                />
                
                <Text style={styles.label}>Email</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Email (opcional)"
                  value={clienteEmailEdit}
                  onChangeText={setClienteEmailEdit}
                  keyboardType="email-address"
                />
                
                <View style={styles.modalBotoes}>
                  <TouchableOpacity 
                    style={[styles.modalBotao, styles.modalBotaoCancelar]} 
                    onPress={() => {
                      setModalEditClienteVisible(false);
                      setClienteEditando(null);
                    }}
                  >
                    <Text style={styles.modalBotaoTexto}>Cancelar</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={[styles.modalBotao, styles.modalBotaoConfirmar]} 
                    onPress={confirmarEdicaoCliente}
                  >
                    <Text style={styles.modalBotaoTexto}>Salvar</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );

  const renderItemHistorico = ({ item }) => {
    const cliente = clientesLista.find(c => c.id === item.clienteId);
    return (
      <View style={styles.vendaItem}>
        <View style={styles.vendaHeader}>
          <Text style={styles.vendaData}>🕒 {item.data}</Text>
          <View style={[
            styles.statusBadge,
            {backgroundColor: 
              item.statusVisita === STATUS_VISITA.VENDA ? '#27ae60' :
              item.statusVisita === STATUS_VISITA.PROMESSA ? '#f39c12' :
              item.statusVisita === STATUS_VISITA.RECUSADO ? '#e74c3c' :
              item.statusVisita === STATUS_VISITA.DEGUSTACAO ? '#9b59b6' :
              '#3498db'
            }
          ]}>
            <Text style={styles.statusBadgeTexto}>
              {item.statusVisita === STATUS_VISITA.VENDA && 'VENDA'}
              {item.statusVisita === STATUS_VISITA.PROMESSA && 'A PRAZO'}
              {item.statusVisita === STATUS_VISITA.RECUSADO && 'RECUSADO'}
              {item.statusVisita === STATUS_VISITA.DEGUSTACAO && 'DEGUSTAÇÃO'}
              {item.statusVisita === STATUS_VISITA.VISITA && 'VISITA'}
            </Text>
          </View>
        </View>
        
        <Text style={styles.vendaCliente}>
          👤 {cliente ? cliente.nome : 'Cliente não encontrado'}
        </Text>
        
        {(item.statusVisita === STATUS_VISITA.VENDA || item.statusVisita === STATUS_VISITA.PROMESSA || item.statusVisita === STATUS_VISITA.DEGUSTACAO) && (
          <>
            <Text style={styles.vendaTotal}>💰 R$ {item.total.toFixed(2)}</Text>
            
            <TouchableOpacity 
              style={styles.botaoRecibo}
              onPress={() => gerarReciboVenda(item, cliente, item.itens)}
            >
              <Text style={styles.botaoReciboTexto}>🧾 RECIBO</Text>
            </TouchableOpacity>
          </>
        )}
        
        {item.itens && item.itens.length > 0 ? (
          <Text style={styles.vendaItens}>
            {item.itens.map(i => `${i.quantidade}x ${i.nome}`).join(', ')}
          </Text>
        ) : (
          <Text style={styles.vendaSemItens}>
            {item.observacoes || 'Sem produtos'}
          </Text>
        )}
      </View>
    );
  };

  const renderHistorico = () => {
    const historicoFiltrado = getHistoricoFiltrado();
    
    return (
      <View style={styles.container}>
        <Text style={styles.title}>📊 HISTÓRICO</Text>
        <Text style={styles.subtitle}>Vendas e visitas registradas</Text>
        
        {/* ========== FILTROS POR DATA ========== */}
        <View style={styles.filtrosContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <TouchableOpacity 
              style={[styles.filtroChip, filtroData === 'todos' && styles.filtroChipAtivo]}
              onPress={() => setFiltroData('todos')}
            >
              <Text style={[styles.filtroChipTexto, filtroData === 'todos' && styles.filtroChipTextoAtivo]}>
                📅 Todas as datas
              </Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.filtroChip, filtroData === 'hoje' && styles.filtroChipAtivo]}
              onPress={() => setFiltroData('hoje')}
            >
              <Text style={[styles.filtroChipTexto, filtroData === 'hoje' && styles.filtroChipTextoAtivo]}>
                📅 Hoje
              </Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.filtroChip, filtroData === 'ontem' && styles.filtroChipAtivo]}
              onPress={() => setFiltroData('ontem')}
            >
              <Text style={[styles.filtroChipTexto, filtroData === 'ontem' && styles.filtroChipTextoAtivo]}>
                📅 Ontem
              </Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.filtroChip, filtroData === '7dias' && styles.filtroChipAtivo]}
              onPress={() => setFiltroData('7dias')}
            >
              <Text style={[styles.filtroChipTexto, filtroData === '7dias' && styles.filtroChipTextoAtivo]}>
                📅 Últimos 7 dias
              </Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.filtroChip, filtroData === '30dias' && styles.filtroChipAtivo]}
              onPress={() => setFiltroData('30dias')}
            >
              <Text style={[styles.filtroChipTexto, filtroData === '30dias' && styles.filtroChipTextoAtivo]}>
                📅 Últimos 30 dias
              </Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.filtroChip, filtroData === 'mes' && styles.filtroChipAtivo]}
              onPress={() => setFiltroData('mes')}
            >
              <Text style={[styles.filtroChipTexto, filtroData === 'mes' && styles.filtroChipTextoAtivo]}>
                📅 Mês atual
              </Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.filtroChip, filtroData === 'personalizado' && styles.filtroChipAtivo]}
              onPress={() => setModalFiltroVisible(true)}
            >
              <Text style={[styles.filtroChipTexto, filtroData === 'personalizado' && styles.filtroChipTextoAtivo]}>
                ⚙️ Período
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* ========== FILTROS POR TIPO ========== */}
        <View style={styles.filtrosContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <TouchableOpacity 
              style={[styles.filtroChip, filtroTipo === 'todos' && styles.filtroChipAtivo]}
              onPress={() => setFiltroTipo('todos')}
            >
              <Text style={[styles.filtroChipTexto, filtroTipo === 'todos' && styles.filtroChipTextoAtivo]}>
                📋 Todos os tipos
              </Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.filtroChip, {backgroundColor: '#27ae60'}, filtroTipo === STATUS_VISITA.VENDA && styles.filtroChipAtivo]}
              onPress={() => setFiltroTipo(STATUS_VISITA.VENDA)}
            >
              <Text style={[styles.filtroChipTexto, {color: 'white'}]}>
                💰 Venda
              </Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.filtroChip, {backgroundColor: '#f39c12'}, filtroTipo === STATUS_VISITA.PROMESSA && styles.filtroChipAtivo]}
              onPress={() => setFiltroTipo(STATUS_VISITA.PROMESSA)}
            >
              <Text style={[styles.filtroChipTexto, {color: 'white'}]}>
                📝 A Prazo
              </Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.filtroChip, {backgroundColor: '#e74c3c'}, filtroTipo === STATUS_VISITA.RECUSADO && styles.filtroChipAtivo]}
              onPress={() => setFiltroTipo(STATUS_VISITA.RECUSADO)}
            >
              <Text style={[styles.filtroChipTexto, {color: 'white'}]}>
                ❌ Recusa
              </Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.filtroChip, {backgroundColor: '#3498db'}, filtroTipo === STATUS_VISITA.VISITA && styles.filtroChipAtivo]}
              onPress={() => setFiltroTipo(STATUS_VISITA.VISITA)}
            >
              <Text style={[styles.filtroChipTexto, {color: 'white'}]}>
                👣 Visita
              </Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.filtroChip, {backgroundColor: '#9b59b6'}, filtroTipo === STATUS_VISITA.DEGUSTACAO && styles.filtroChipAtivo]}
              onPress={() => setFiltroTipo(STATUS_VISITA.DEGUSTACAO)}
            >
              <Text style={[styles.filtroChipTexto, {color: 'white'}]}>
                🍷 Degustação
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* ========== RESUMO DOS FILTROS ========== */}
        {(filtroData !== 'todos' || filtroTipo !== 'todos') && (
          <View style={styles.resumoFiltro}>
            <Text style={styles.resumoFiltroTexto}>
              Mostrando {historicoFiltrado.length} registro(s)
              {filtroData !== 'todos' && (
                filtroData === 'hoje' ? ' de hoje' :
                filtroData === 'ontem' ? ' de ontem' :
                filtroData === '7dias' ? ' dos últimos 7 dias' :
                filtroData === '30dias' ? ' dos últimos 30 dias' :
                filtroData === 'mes' ? ' do mês atual' :
                ' do período selecionado'
              )}
              {filtroTipo !== 'todos' && (
                filtroTipo === STATUS_VISITA.VENDA ? ' do tipo Venda' :
                filtroTipo === STATUS_VISITA.PROMESSA ? ' do tipo A Prazo' :
                filtroTipo === STATUS_VISITA.RECUSADO ? ' do tipo Recusa' :
                filtroTipo === STATUS_VISITA.VISITA ? ' do tipo Visita' :
                ' do tipo Degustação'
              )}
            </Text>
            <TouchableOpacity onPress={() => {
              setFiltroData('todos');
              setFiltroTipo('todos');
            }}>
              <Text style={styles.limparFiltro}>✕ Limpar tudo</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ========== LISTA DE REGISTROS COM FLATLIST (SEM SCROLLVIEW ENVOLVENDO) ========== */}
        {historicoFiltrado.length === 0 ? (
          <View style={[styles.lista, styles.emptyContainer]}>
            <Text style={styles.emptyEmoji}>📭</Text>
            <Text style={styles.empty}>Nenhum registro encontrado</Text>
            <Text style={styles.emptySub}>Tente outros filtros</Text>
          </View>
        ) : (
          <FlatList
            data={historicoFiltrado}
            renderItem={renderItemHistorico}
            keyExtractor={item => item.id.toString()}
            showsVerticalScrollIndicator={true}
            contentContainerStyle={styles.lista}
            style={{ flex: 1 }}
          />
        )}

        {/* ========== MODAL DE FILTRO PERSONALIZADO ========== */}
        <Modal
          animationType="slide"
          transparent={true}
          visible={modalFiltroVisible}
          onRequestClose={() => setModalFiltroVisible(false)}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>📅 Filtro Personalizado</Text>
              
              <Text style={styles.label}>Data inicial:</Text>
              <TextInput
                style={styles.input}
                placeholder="DD/MM/AAAA"
                value={dataInicio}
                onChangeText={setDataInicio}
                keyboardType="numeric"
              />
              
              <Text style={styles.label}>Data final:</Text>
              <TextInput
                style={styles.input}
                placeholder="DD/MM/AAAA"
                value={dataFim}
                onChangeText={setDataFim}
                keyboardType="numeric"
              />
              
              <Text style={styles.avisoInfo}>
                Digite as datas no formato DD/MM/AAAA
              </Text>
              
              <View style={styles.modalBotoes}>
                <TouchableOpacity 
                  style={[styles.modalBotao, styles.modalBotaoCancelar]} 
                  onPress={() => {
                    setModalFiltroVisible(false);
                    setDataInicio('');
                    setDataFim('');
                  }}
                >
                  <Text style={styles.modalBotaoTexto}>Cancelar</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[styles.modalBotao, styles.modalBotaoConfirmar]} 
                  onPress={() => {
                    if (dataInicio && dataFim) {
                      setFiltroData('personalizado');
                      setModalFiltroVisible(false);
                    } else {
                      Alert.alert('⚠️ Atenção', 'Preencha as duas datas');
                    }
                  }}
                >
                  <Text style={styles.modalBotaoTexto}>Aplicar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    );
  };

  const renderClientes = () => {
    const clientesPagosFiltrados = getClientesFiltrados(clientesPagos);
    const clientesAReceberFiltrados = getClientesFiltrados(clientesAReceber);
    const clientesExcluidosFiltrados = getClientesFiltrados(clientesExcluidos);

    return (
      <View style={styles.container}>
        <Text style={styles.title}>👥 CLIENTES</Text>
        <Text style={styles.subtitle}>Organizados por status</Text>
        
        {/* Campo de busca na tela de clientes */}
        <View style={styles.buscaContainer}>
          <TextInput
            style={styles.buscaInput}
            placeholder="🔍 Buscar por nome, endereço, telefone ou email"
            value={buscaCliente}
            onChangeText={setBuscaCliente}
            placeholderTextColor="#95a5a6"
          />
          {buscaCliente !== '' && (
            <TouchableOpacity 
              style={styles.buscaLimpar}
              onPress={() => setBuscaCliente('')}
            >
              <Text style={styles.buscaLimparTexto}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
        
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
        
        <View style={styles.tabsContainer}>
          <TouchableOpacity 
            style={[styles.tab, styles.tabAtiva]}
            onPress={() => {}}
          >
            <Text style={styles.tabTexto}>
              ✅ PAGOS ({clientesPagos.length})
              {buscaCliente && ` • ${clientesPagosFiltrados.length}`}
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.tab, styles.tabAtiva]}
            onPress={() => {}}
          >
            <Text style={styles.tabTexto}>
              ⏳ A RECEBER ({clientesAReceber.length})
              {buscaCliente && ` • ${clientesAReceberFiltrados.length}`}
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.tab, styles.tabAtiva]}
            onPress={() => {}}
          >
            <Text style={styles.tabTexto}>
              ❌ EXCLUÍDOS ({clientesExcluidos.length})
              {buscaCliente && ` • ${clientesExcluidosFiltrados.length}`}
            </Text>
          </TouchableOpacity>
        </View>
        
        {/* CLIENTES PAGOS */}
        <View style={styles.lista}>
          <Text style={styles.label}>
            ✅ CLIENTES PAGOS {buscaCliente && `(mostrando ${clientesPagosFiltrados.length})`}
          </Text>
          
          {clientesPagosFiltrados.length === 0 ? (
            <Text style={styles.empty}>
              {buscaCliente ? 'Nenhum cliente encontrado com essa busca' : 'Nenhum cliente pago'}
            </Text>
          ) : (
            <ScrollView style={styles.scrollInterno}>
              {clientesPagosFiltrados.map((cliente) => (
                <View key={cliente.id.toString()} style={styles.clienteItem}>
                  <View style={styles.clienteHeader}>
                    <Text style={styles.clienteNome}>👤 {cliente.nome}</Text>
                    <View style={styles.clienteAcoes}>
                      <TouchableOpacity 
                        style={styles.botaoEditarCliente}
                        onPress={() => handleEditCliente(cliente)}
                      >
                        <Text style={styles.botaoEditarTexto}>✏️</Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={styles.botaoMover}
                        onPress={() => handleMudarStatusCliente(cliente.id, STATUS_CLIENTE.A_RECEBER)}
                      >
                        <Text style={styles.botaoMoverTexto}>⏳ Mover</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                  
                  <Text style={styles.clienteEndereco}>🏠 {cliente.endereco}</Text>
                  {cliente.telefone && <Text style={styles.clienteTelefone}>📞 {cliente.telefone}</Text>}
                  {cliente.email && <Text style={styles.clienteEmail}>✉️ {cliente.email}</Text>}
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
        
        {/* CLIENTES A RECEBER */}
        <View style={[styles.lista, {marginTop: 15}]}>
          <Text style={styles.label}>
            ⏳ CLIENTES A RECEBER {buscaCliente && `(mostrando ${clientesAReceberFiltrados.length})`}
          </Text>
          
          {clientesAReceberFiltrados.length === 0 ? (
            <Text style={styles.empty}>
              {buscaCliente ? 'Nenhum cliente encontrado com essa busca' : 'Nenhum cliente a receber'}
            </Text>
          ) : (
            <ScrollView style={styles.scrollInterno}>
              {clientesAReceberFiltrados.map((cliente) => (
                <View key={cliente.id.toString()} style={styles.clienteItem}>
                  <View style={styles.clienteHeader}>
                    <Text style={styles.clienteNome}>👤 {cliente.nome}</Text>
                    <View style={styles.clienteAcoes}>
                      <TouchableOpacity 
                        style={styles.botaoEditarCliente}
                        onPress={() => handleEditCliente(cliente)}
                      >
                        <Text style={styles.botaoEditarTexto}>✏️</Text>
                      </TouchableOpacity>
                      <View style={styles.botoesStatus}>
                        <TouchableOpacity 
                          style={styles.botaoMoverPago}
                          onPress={() => handleMudarStatusCliente(cliente.id, STATUS_CLIENTE.PAGO)}
                        >
                          <Text style={styles.botaoMoverPagoTexto}>✅ Pagar</Text>
                        </TouchableOpacity>
                        
                        <TouchableOpacity 
                          style={styles.botaoMoverExcluido}
                          onPress={() => handleMudarStatusCliente(cliente.id, STATUS_CLIENTE.EXCLUIDO)}
                        >
                          <Text style={styles.botaoMoverExcluidoTexto}>❌ Excluir</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                  
                  <Text style={styles.clienteEndereco}>🏠 {cliente.endereco}</Text>
                  {cliente.telefone && <Text style={styles.clienteTelefone}>📞 {cliente.telefone}</Text>}
                  {cliente.email && <Text style={styles.clienteEmail}>✉️ {cliente.email}</Text>}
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
        
        {/* CLIENTES EXCLUÍDOS */}
        <View style={[styles.lista, {marginTop: 15}]}>
          <Text style={styles.label}>
            ❌ CLIENTES EXCLUÍDOS {buscaCliente && `(mostrando ${clientesExcluidosFiltrados.length})`}
          </Text>
          
          {clientesExcluidosFiltrados.length === 0 ? (
            <Text style={styles.empty}>
              {buscaCliente ? 'Nenhum cliente encontrado com essa busca' : 'Nenhum cliente excluído'}
            </Text>
          ) : (
            <ScrollView style={styles.scrollInterno}>
              {clientesExcluidosFiltrados.map((cliente) => (
                <View key={cliente.id.toString()} style={styles.clienteItem}>
                  <View style={styles.clienteHeader}>
                    <Text style={styles.clienteNome}>👤 {cliente.nome}</Text>
                    <View style={styles.clienteAcoes}>
                      <TouchableOpacity 
                        style={styles.botaoEditarCliente}
                        onPress={() => handleEditCliente(cliente)}
                      >
                        <Text style={styles.botaoEditarTexto}>✏️</Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={styles.botaoMover}
                        onPress={() => handleMudarStatusCliente(cliente.id, STATUS_CLIENTE.A_RECEBER)}
                      >
                        <Text style={styles.botaoMoverTexto}>↩️ Reativar</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                  
                  <Text style={styles.clienteEndereco}>🏠 {cliente.endereco}</Text>
                  {cliente.telefone && <Text style={styles.clienteTelefone}>📞 {cliente.telefone}</Text>}
                  {cliente.email && <Text style={styles.clienteEmail}>✉️ {cliente.email}</Text>}
                  <Text style={styles.clienteExcluido}>❌ Cliente excluído</Text>
                  <Text style={styles.clienteVisitas}>👣 Visitas: {cliente.visitas.length}</Text>
                </View>
              ))}
            </ScrollView>
          )}
        </View>
      </View>
    );
  };

  const renderMapa = () => (
    <View style={styles.container}>
      <Text style={styles.title}>🗺️ MAPA DE CLIENTES</Text>
      <Text style={styles.subtitle}>Funcionalidade em desenvolvimento</Text>
      
      <View style={styles.mapaEmBreve}>
        <Text style={styles.mapaEmBreveTitulo}>🗺️</Text>
        <Text style={styles.mapaEmBreveTexto}>Mapa interativo em desenvolvimento</Text>
        <Text style={styles.mapaEmBreveDescricao}>
          Em breve você poderá visualizar seus clientes no mapa e registrar visitas com um toque.
        </Text>
      </View>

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

  return (
    <View style={styles.telaCompleta}>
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

      <ScrollView style={styles.conteudo}>
        {telaAtiva === 'produtos' && renderProdutos()}
        {telaAtiva === 'vendas' && renderVendas()}
        {telaAtiva === 'clientes' && renderClientes()}
        {telaAtiva === 'mapa' && renderMapa()}
        {telaAtiva === 'historico' && renderHistorico()}
      </ScrollView>

      <Text style={styles.footer}>✅ APP VENDAS OFFLINE</Text>
    </View>
  );
}

const styles = StyleSheet.create({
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
    marginBottom: 15,
    elevation: 3,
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
  produtoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  produtoNome: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
    flex: 1,
  },
  produtoAcoes: {
    flexDirection: 'row',
  },
  botaoEditar: {
    backgroundColor: '#f39c12',
    padding: 6,
    borderRadius: 4,
    marginRight: 5,
  },
  botaoEditarTexto: {
    color: 'white',
    fontSize: 14,
  },
  botaoExcluir: {
    backgroundColor: '#e74c3c',
    padding: 6,
    borderRadius: 4,
  },
  botaoExcluirTexto: {
    color: 'white',
    fontSize: 14,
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
  produtosScroll: {
    flexDirection: 'row',
    marginVertical: 10,
  },
  produtoCard: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
    marginRight: 12,
    width: 160,
    borderWidth: 1,
    borderColor: '#ecf0f1',
  },
  produtoCardNome: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 4,
  },
  produtoCardPreco: {
    fontSize: 14,
    color: '#e74c3c',
    fontWeight: 'bold',
    marginBottom: 2,
  },
  produtoCardEstoque: {
    fontSize: 12,
    color: '#3498db',
    marginBottom: 8,
  },
  produtoCardBotao: {
    backgroundColor: '#27ae60',
    padding: 8,
    borderRadius: 4,
    alignItems: 'center',
  },
  produtoCardBotaoDisabled: {
    backgroundColor: '#95a5a6',
  },
  produtoCardBotaoTexto: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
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
  itemCarrinhoInfo: {
    flex: 1,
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
  itemCarrinhoSubtotal: {
    fontSize: 14,
    color: '#27ae60',
    fontWeight: 'bold',
    marginTop: 5,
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
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  botaoFinalizarTexto: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  avisoTexto: {
    color: '#e74c3c',
    textAlign: 'center',
    marginTop: 10,
    fontSize: 12,
  },
  avisoInfo: {
    color: '#3498db',
    textAlign: 'center',
    marginTop: 10,
    fontSize: 12,
    fontStyle: 'italic',
  },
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
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  modalSubtitulo: {
    fontSize: 16,
    marginBottom: 15,
    textAlign: 'center',
    color: '#34495e',
  },
  modalScroll: {
    maxHeight: 300,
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
  clienteTelefoneModal: {
    fontSize: 12,
    color: '#3498db',
    marginTop: 2,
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
  modalBotoes: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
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
  vendaItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#ecf0f1',
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    marginBottom: 8,
  },
  vendaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  vendaData: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2c3e50',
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
  vendaSemItens: {
    fontSize: 12,
    color: '#7f8c8d',
    marginTop: 3,
    fontStyle: 'italic',
  },
  botaoRecibo: {
    backgroundColor: '#34495e',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  botaoReciboTexto: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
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
  clienteItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#ecf0f1',
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    marginBottom: 8,
  },
  clienteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  clienteNome: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
    flex: 1,
  },
  clienteAcoes: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  botaoEditarCliente: {
    backgroundColor: '#f39c12',
    padding: 6,
    borderRadius: 4,
    marginRight: 5,
  },
  botaoMover: {
    backgroundColor: '#3498db',
    padding: 6,
    borderRadius: 4,
    marginLeft: 5,
  },
  botaoMoverTexto: {
    color: 'white',
    fontSize: 10,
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
  clienteEmail: {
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
  botaoVenderCliente: {
    backgroundColor: '#27ae60',
    padding: 8,
    borderRadius: 4,
    flex: 1,
    marginRight: 4,
    alignItems: 'center',
  },
  botaoVenderClienteTexto: {
    color: 'white',
    fontSize: 11,
    fontWeight: 'bold',
  },
  botoesStatus: {
    flexDirection: 'row',
    marginLeft: 5,
  },
  botaoMoverPago: {
    backgroundColor: '#27ae60',
    padding: 6,
    borderRadius: 4,
    marginRight: 5,
  },
  botaoMoverPagoTexto: {
    color: 'white',
    fontSize: 10,
  },
  botaoMoverExcluido: {
    backgroundColor: '#e74c3c',
    padding: 6,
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
  mapaEmBreve: {
    backgroundColor: '#f0f8ff',
    padding: 30,
    borderRadius: 15,
    marginTop: 20,
    marginBottom: 20,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#3498db',
    borderStyle: 'dashed',
  },
  mapaEmBreveTitulo: {
    fontSize: 48,
    marginBottom: 15,
  },
  mapaEmBreveTexto: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 10,
    textAlign: 'center',
  },
  mapaEmBreveDescricao: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
    lineHeight: 20,
  },
  footer: {
    textAlign: 'center',
    color: '#27ae60',
    padding: 8,
    fontSize: 11,
    fontWeight: 'bold',
    backgroundColor: '#ecf0f1',
  },
  
  filtrosContainer: {
    backgroundColor: 'white',
    paddingVertical: 15,
    paddingHorizontal: 10,
    borderRadius: 10,
    marginBottom: 10,
    elevation: 2,
  },
  filtroChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#ecf0f1',
    borderRadius: 20,
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#bdc3c7',
  },
  filtroChipAtivo: {
    backgroundColor: '#3498db',
    borderColor: '#2980b9',
  },
  filtroChipTexto: {
    color: '#2c3e50',
    fontSize: 13,
    fontWeight: '500',
  },
  filtroChipTextoAtivo: {
    color: 'white',
    fontWeight: 'bold',
  },
  resumoFiltro: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f0f8ff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#b8e0ff',
  },
  resumoFiltroTexto: {
    color: '#2c3e50',
    fontSize: 13,
  },
  limparFiltro: {
    color: '#e74c3c',
    fontSize: 12,
    fontWeight: 'bold',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 15,
    opacity: 0.5,
  },
  emptySub: {
    color: '#95a5a6',
    fontSize: 13,
    marginTop: 8,
    textAlign: 'center',
  },
  
  // ========== ESTILOS PARA BUSCA ==========
  buscaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 10,
    marginBottom: 15,
    paddingHorizontal: 15,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#ecf0f1',
  },
  buscaInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 14,
    color: '#2c3e50',
  },
  buscaLimpar: {
    padding: 8,
  },
  buscaLimparTexto: {
    color: '#e74c3c',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default App;