# Análise de Glosas - Hub de Serviços Energinova

Sistema de análise de glosas com dashboard interativo, filtros e indicadores de desempenho.

## 🚀 Instalação e Execução

### Pré-requisitos
- Node.js 18+ instalado
- npm ou yarn

### Passos

1. **Instalar dependências**
```bash
npm install
```

2. **Executar em modo desenvolvimento**
```bash
npm run dev
```

3. **Acessar no navegador**
```
http://localhost:3000
```

## 📦 Build para produção

```bash
npm run build
```

Os arquivos serão gerados na pasta `dist/`

## 📊 Funcionalidades

### Dashboard
- Total de glosas e valor total
- Horas perdidas
- Equipes afetadas
- Indicadores de tendência
- Gráficos de evolução mensal
- Top 10 equipes
- Análise Pareto de causas

### Filtros
- Por período (data início/fim)
- Por equipe
- Por causa raiz
- Por mês

### Análises
- **Por Equipe**: Ranking, valor hora, ocorrências, status
- **Por Causa Raiz**: Pareto com regra 80/20
- **Tabela Hora-Equipe**: Valores de custo por equipe

### Edição e Exportação
- Edição inline dos dados
- Recálculo automático de glosas
- Exportação para Excel (.xlsx)

## 📁 Estrutura do Arquivo Excel

O sistema espera um arquivo Excel com duas sheets:

### Sheet "Dados"
| Coluna | Descrição |
|--------|-----------|
| Data | Data da ocorrência |
| EQUIPE | Código da equipe |
| Status | Status da glosa |
| Indisponibilidade Apurada | Horas de indisponibilidade |
| Vlr. Glosa | Valor calculado (Horas × Vlr. Hora) |
| Responsabilidade | Causa raiz |
| ... | Outras colunas |

### Sheet "Planilha2"
| Coluna | Descrição |
|--------|-----------|
| EQUIPE | Código da equipe |
| VALOR HORA | Valor hora da equipe |
| VALOR DIA | Valor dia da equipe |
| R$ EQUIPE | Custo total da equipe |
| ... | Outras colunas |

## 🔧 Tecnologias

- React 18
- Vite
- Tailwind CSS
- Recharts (gráficos)
- Lucide React (ícones)
- XLSX (leitura/escrita Excel)

## 📝 Licença

Uso interno - Energinova Engenharia
