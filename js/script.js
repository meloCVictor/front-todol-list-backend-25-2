// js/script.js

// --- CONFIGURAÇÃO E SELETORES GLOBAIS ---

// A URL base da nossa API. O frontend vai fazer todas as requisições para este endereço.
// É a "ponte" entre o frontend e o backend.
const API_URL = 'http://localhost:3000/tarefas';

// Mapeamento dos elementos das colunas para facilitar o acesso via JavaScript.
// Usamos um objeto para associar o status de uma tarefa ao elemento HTML correspondente.
const colunas = {
    'pendente': document.getElementById('lista-a-fazer'),
    'em_progresso': document.getElementById('lista-em-progresso'),
    'concluido': document.getElementById('lista-concluido')
};

// Seletores para o formulário de nova tarefa.
const formNovaTarefa = document.getElementById('form-nova-tarefa');
const inputDescricao = document.getElementById('input-descricao');

// --- FUNÇÕES DE COMUNICAÇÃO COM A API ---
// Estas são as funções que o frontend usa para "conversar" com o backend.
// Os alunos precisarão construir as rotas no backend que respondam a estas requisições.

/**
 * Busca todas as tarefas na API (GET /tarefas) e as renderiza na tela.
 */
async function carregarTarefas() {
    // Limpa todas as colunas para evitar duplicatas ao recarregar.
    Object.values(colunas).forEach(col => col.innerHTML = '');

    try {
        // Faz a requisição GET para a API. `fetch` retorna uma Promise.
        const response = await fetch(API_URL);
        if (!response.ok) {
            // Se a resposta não for bem-sucedida (ex: erro 500), lança um erro.
            throw new Error('Erro ao buscar tarefas do servidor.');
        }
        // Converte a resposta em JSON.
        const tarefas = await response.json();
        
        // Para cada tarefa retornada, cria um card e o adiciona na coluna correta.
        tarefas.forEach(tarefa => {
            const card = criarCardTarefa(tarefa);
            colunas[tarefa.status].appendChild(card);
        });
    } catch (error) {
        console.error("Falha ao carregar tarefas:", error);
        alert("Não foi possível carregar as tarefas. Verifique se o servidor backend está rodando na porta 3000.");
    }
}

/**
 * Envia uma nova tarefa para a API (POST /tarefas).
 * @param {string} descricao - A descrição da nova tarefa.
 */
async function criarTarefa(descricao) {
    try {
        // Faz a requisição POST, enviando a descrição no corpo (body) da requisição.
        await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ descricao: descricao }) // O status inicial é definido pelo backend.
        });
        // Após criar, recarrega todas as tarefas para exibir a nova.
        await carregarTarefas();
    } catch (error) {
        console.error("Falha ao criar tarefa:", error);
    }
}

/**
 * Atualiza o status de uma tarefa na API (PUT /tarefas/:id).
 * @param {number} id - O ID da tarefa a ser atualizada.
 * @param {string} novoStatus - O novo status da tarefa.
 */
async function atualizarStatusTarefa(id, novoStatus) {
    try {
        // Faz a requisição PUT para o endpoint específico do ID, enviando o novo status.
        await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: novoStatus })
        });
    } catch (error) {
        console.error("Falha ao atualizar tarefa:", error);
        // Em caso de erro, recarrega as tarefas para reverter a mudança visual.
        await carregarTarefas();
    }
}

/**
 * Deleta uma tarefa da API (DELETE /tarefas/:id).
 * @param {number} id - O ID da tarefa a ser deletada.
 */
async function deletarTarefa(id) {
    try {
        // Faz a requisição DELETE para o endpoint específico do ID.
        await fetch(`${API_URL}/${id}`, {
            method: 'DELETE'
        });
        // Após deletar, recarrega as tarefas para remover o card da tela.
        await carregarTarefas();
    } catch (error) {
        console.error("Falha ao deletar tarefa:", error);
    }
}

// --- FUNÇÕES DE RENDERIZAÇÃO E MANIPULAÇÃO DO DOM ---

/**
 * Cria o elemento HTML (card) para uma tarefa.
 * @param {{id: number, descricao: string, status: string}} tarefa - Objeto da tarefa.
 * @returns {HTMLElement} - O elemento do card criado.
 */
function criarCardTarefa(tarefa) {
    const div = document.createElement('div');
    div.className = 'task-card';
    div.setAttribute('draggable', 'true'); // Permite que o card seja arrastável.
    div.dataset.id = tarefa.id; // Armazena o ID da tarefa no próprio elemento.

    const span = document.createElement('span');
    span.textContent = tarefa.descricao;
    div.appendChild(span);

    const deleteButton = document.createElement('button');
    deleteButton.className = 'delete-button';
    deleteButton.textContent = '✖';
    // Adiciona o evento de clique para deletar a tarefa.
    deleteButton.onclick = () => {
        if (confirm(`Tem certeza que deseja deletar a tarefa "${tarefa.descricao}"?`)) {
            deletarTarefa(tarefa.id);
        }
    };
    div.appendChild(deleteButton);
    
    // Adiciona o evento que é acionado quando o usuário começa a arrastar o card.
    div.addEventListener('dragstart', handleDragStart);

    return div;
}

// --- LÓGICA DE DRAG AND DROP ---

let draggedItem = null; // Variável para guardar a referência do item sendo arrastado.

function handleDragStart(e) {
    draggedItem = e.target; // Guarda o elemento que está sendo arrastado.
    // Adiciona uma classe para dar um feedback visual.
    setTimeout(() => e.target.classList.add('dragging'), 0);
}

// Adiciona os eventos de 'arrastar sobre' e 'soltar' para cada coluna.
Object.values(colunas).forEach(coluna => {
    const colunaContainer = coluna.parentElement;

    // Permite que um elemento seja solto sobre a coluna.
    colunaContainer.addEventListener('dragover', (e) => {
        e.preventDefault(); 
    });

    // É acionado quando o usuário solta o card sobre a coluna.
    colunaContainer.addEventListener('drop', (e) => {
        e.preventDefault();
        if (draggedItem) {
            // Remove a classe de feedback visual.
            draggedItem.classList.remove('dragging');
            // Adiciona o card à nova coluna.
            coluna.appendChild(draggedItem);
            
            // Pega o ID do card e o novo status da coluna de destino.
            const id = draggedItem.dataset.id;
            const novoStatus = colunaContainer.dataset.status;
            
            // Chama a API para atualizar o status no banco de dados.
            atualizarStatusTarefa(id, novoStatus);
            
            draggedItem = null; // Limpa a referência.
        }
    });
});


// --- EVENT LISTENERS PRINCIPAIS ---

// Adiciona o listener para o envio do formulário de nova tarefa.
formNovaTarefa.addEventListener('submit', (e) => {
    e.preventDefault(); // Impede o comportamento padrão de recarregar a página.
    const descricao = inputDescricao.value.trim();
    if (descricao) {
        criarTarefa(descricao);
        inputDescricao.value = ''; // Limpa o campo do formulário.
    }
});

// Quando o conteúdo do DOM estiver completamente carregado, chama a função para carregar as tarefas.
document.addEventListener('DOMContentLoaded', carregarTarefas);
