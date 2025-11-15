class BracketHubApp {
  constructor() {
    // 1. Store the full list of tournaments
    this.allTournaments = [];

    // 2. Find HTML elements
    this.tournamentGrid = document.querySelector("#tournamentsSection .tournament-grid");
    this.adminTableBody = document.querySelector("#adminPanelSection tbody");
    
    // --- NEW: Find the filter dropdown ---
    this.platformFilter = document.querySelector("#platform-filter");

    // 3. Find Modal elements
    this.createBtn = document.getElementById('btn-submit-tournament');
    this.tournNameInput = document.getElementById('tourn-name');
    this.tournGameInput = document.getElementById('tourn-game');
    this.tournSlotsInput = document.getElementById('tourn-slots');
    this.tournPrizeInput = document.getElementById('tourn-prize');
    
    // 4. Add event listeners
    if (this.createBtn) {
      this.createBtn.addEventListener('click', this.createNewTournament.bind(this));
    }
    if (this.adminTableBody) {
      this.adminTableBody.addEventListener('click', this.handleAdminTableClick.bind(this));
    }
    if (this.platformFilter) {
      this.platformFilter.addEventListener('change', this.renderTournamentCards.bind(this));
    }
  }

  // Fetch the data 
  async loadData() {
    try {
      const response = await fetch('/api/tournaments'); 
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          window.location.href = '/login';
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      this.allTournaments = await response.json();
      
      this.renderTournamentCards();
      this.renderAdminTable();

    } catch (error) {
      console.error("Could not load data:", error);
    }
  }
  
  // filters the list before rendering
  renderTournamentCards() {
    if (!this.tournamentGrid) return; 
    
    // 1. Get the current filter value
    const filterValue = this.platformFilter.value;

    // 2. Filter the main list
    let tournamentsToRender;
    if (filterValue === 'All') {
      tournamentsToRender = this.allTournaments;
    } else {
      tournamentsToRender = this.allTournaments.filter(t => t.platform === filterValue);
    }

    // 3. Render the filtered list
    this.tournamentGrid.innerHTML = ""; 
    tournamentsToRender.forEach(card => {
      const tagsHtml = card.tags.map(tag => 
        `<span class="tag ${tag.type}">${tag.text}</span>`
      ).join('');

      const cardHtml = `
        <div class="tournament-card">
          <img src="${card.image}" alt="Game Image" class="tournament-img" />
          <div class="card-details">
            <h2>${card.title} ${card.isLive ? '<span class="live-badge">LIVE</span>' : ''}</h2>
            <p>${card.statusText}</p>
            <div class="slots">${card.players}</div>
            <div class="tags">${tagsHtml}</div>
            <a href="${card.buttonLink}" class="card-btn">${card.buttonText}</a>
          </div>
        </div>
      `;
      this.tournamentGrid.insertAdjacentHTML('beforeend', cardHtml);
    });
  }

  // renders from the stored 'allTournaments' list
  renderAdminTable() {
    if (!this.adminTableBody) return; 
    this.adminTableBody.innerHTML = ""; 

    this.allTournaments.forEach(row => {
      const rowHtml = `
        <tr>
          <td>${row.title}</td>
          <td>${row.game}</td>
          <td>${row.platform}</td> <!-- Added Platform to admin table -->
          <td>${row.status.toLowerCase()}</td>
          <td>${row.players}</td>
          <td>
            <a href="#" class="action-btn view">${row.actionText}</a> 
            <a href="#" class="action-btn delete" data-id="${row._id}">Delete</a>
          </td>
        </tr>
      `;
      this.adminTableBody.insertAdjacentHTML('beforeend', rowHtml);
    });
  }

  async createNewTournament() {
    const name = this.tournNameInput.value;
    const game = this.tournGameInput.value;
    const slots = this.tournSlotsInput.value;
    const prize = this.tournPrizeInput.value;
    const platform = (game === 'BGMI' || game === 'Free Fire' || game === 'Call of Duty') ? 'Mobile' : 'PC';

    if (!name || !game || !slots) {
      alert('Please fill in at least Name, Game, and Slots.');
      return;
    }

    const newTournamentData = {
      title: name,
      game: game,
      platform: platform, 
      status: "Upcoming",
      players: `0/${slots}`,
      tags: [{"type": "purple", "text": "5v5"}, {"type": "dark", "text": "Online"}],
      image: `https://placehold.co/340x170/232327/FFF?text=${game.replace(' ', '+')}`, 
      statusText: "Just added!",
      isLive: false,
      buttonText: "Register Now",
      buttonLink: "#",
      actionText: "Manage"
    };

    try {
      const response = await fetch('/api/tournaments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTournamentData),
      });
      
      if (!response.ok) throw new Error('Server failed to create tournament');
      
      await this.loadData(); 

      this.tournNameInput.value = '';
      this.tournGameInput.value = '';
      this.tournSlotsInput.value = '';
      this.tournPrizeInput.value = '';
      window.location.hash = '#adminPanelSection';
      
    } catch (error) {
      console.error("Failed to create tournament:", error);
    }
  }
  
  handleAdminTableClick(event) {
    if (event.target.classList.contains('delete')) {
      event.preventDefault(); 
      const tournamentId = event.target.dataset.id;
      const tournamentTitle = event.target.closest('tr').querySelector('td').textContent;
      const isConfirmed = confirm(`Are you sure you want to delete "${tournamentTitle}"?`);
      if (isConfirmed) {
        this.deleteTournament(tournamentId);
      }
    }
  }

  async deleteTournament(idToDelete) {
    try {
      const response = await fetch(`/api/tournaments/${idToDelete}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Server failed to delete tournament');
      this.loadData(); 
    } catch (error) {
      console.error('Failed to delete tournament:', error);
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const app = new BracketHubApp(); 
  app.loadData();
});