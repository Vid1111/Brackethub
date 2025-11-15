const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const bcrypt = require('bcryptjs');

const app = express();
const port = 3000;

// 1. MongoDB Connection 
const MONGO_URI = 'mongodb+srv://vidag036_db_user:cmrxw7RDluXLJAOq@cluster0.s7o95li.mongodb.net/BracketHubDB?appName=Cluster0';

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('Successfully connected to MongoDB Atlas!');
    seedDatabase();
  })
  .catch(err => console.error('MongoDB connection error:', err));


// 2. Mongoose Schemas 
const tournamentSchema = new mongoose.Schema({
  title: String,
  game: String,
  platform: { type: String, enum: ['PC', 'Mobile'] }, 
  status: String,
  players: String,
  tags: [Object],
  image: String,
  statusText: String,
  isLive: Boolean,
  buttonText: String,
  buttonLink: String,
  actionText: String
});
const Tournament = mongoose.model('Tournament', tournamentSchema);

// User Schema 
const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['user', 'admin'], default: 'user' }
});
const User = mongoose.model('User', userSchema);


// 3. CONFIGURATION & MIDDLEWARE 
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: 'a-very-secret-key-for-your-project',
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({ mongoUrl: MONGO_URI })
}));

app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  next();
});

function isAuthenticated(req, res, next) {
  if (req.session.user) return next();
  res.redirect('/login');
}
function isAdmin(req, res, next) {
  if (req.session.user && req.session.user.role === 'admin') return next();
  res.redirect('/');
}


// 4. HTML PAGE ROUTES 
app.get('/', isAuthenticated, (req, res) => {
  res.render('index', { pageTitle: 'BracketHub - Home' });
});
app.get('/login', (req, res) => { res.render('login', { pageTitle: 'Log In' }); });
app.get('/signup', (req, res) => { res.render('signup', { pageTitle: 'Sign Up' }); });

app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (user && await bcrypt.compare(password, user.password)) {
    req.session.user = { id: user._id, email: user.email, role: user.role };
    res.redirect('/');
  } else {
    res.redirect('/login');
  }
});
app.post('/signup', async (req, res) => {
  const { email, password } = req.body;
  const hashedPassword = await bcrypt.hash(password, 10);
  try {
    const newUser = new User({ email, password: hashedPassword });
    await newUser.save();
    res.redirect('/login');
  } catch (err) {
    res.redirect('/signup');
  }
});
app.get('/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) return next(err);
    res.redirect('/login');
  });
});


// 5. API ROUTES 

// READ (Get all tournaments)
app.get('/api/tournaments', isAuthenticated, async (req, res) => {
  try {
    const tournaments = await Tournament.find().sort({ _id: -1 });
    res.json(tournaments);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching tournaments', error: err });
  }
});

// CREATE (Admins must now also send 'platform')
app.post('/api/tournaments', isAuthenticated, isAdmin, async (req, res) => {
  const newTournament = new Tournament(req.body);
  try {
    const savedTournament = await newTournament.save();
    console.log('Created new tournament:', savedTournament.title);
    res.status(201).json(savedTournament);
  } catch (err) {
    res.status(500).json({ message: 'Error creating tournament', error: err });
  }
});

app.put('/api/tournaments/:id', isAuthenticated, isAdmin, async (req, res) => {
});

app.delete('/api/tournaments/:id', isAuthenticated, isAdmin, async (req, res) => {
});


// 6. START THE SERVER 
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});


// 7. SEED FUNCTION 
async function seedDatabase() {
  try {
    // 1. Delete ALL existing tournaments
    await Tournament.deleteMany({});
    console.log('Cleared old tournaments.');

    // 2. Insert the 6 default tournaments
    await Tournament.insertMany([
      // PC Games
      { title: "Valorant Champions Tour", game: "Valorant", platform: "PC", status: "Upcoming", players: "8/16", tags: [{type: "purple", text: "5v5"}, {type: "dark", text: "Online"}], image: "valorant.jpg", statusText: "Starts in 3 days", isLive: false, buttonText: "Register Now", buttonLink: "#", actionText: "Manage" },
      { title: "Apex Legends Global Series", game: "Apex Legends", platform: "PC", status: "Live", players: "16/16", tags: [{type: "purple", text: "3v3"}, {type: "dark", text: "Online"}], image: "apexlegend.jpg", statusText: "Finals - Round 3", isLive: true, buttonText: "Watch Live", buttonLink: "#tournamentDetailView", actionText: "Manage" },
      { title: "League of Legends Open", game: "League of Legends", platform: "PC", status: "Completed", players: "32/32", tags: [{type: "purple", text: "5v5"}, {type: "dark", text: "Offline"}], image: "leagueoflegends.jpg", statusText: "Completed Yesterday", isLive: false, buttonText: "View Bracket", buttonLink: "#tournamentDetailView", actionText: "View" },
      
      // Mobile Games
      { title: "BGMI India Series", game: "BGMI", platform: "Mobile", status: "Upcoming", players: "20/64", tags: [{type: "purple", text: "Squad"}, {type: "dark", text: "Online"}], image: "bgmi.jpg", statusText: "Starts next week", isLive: false, buttonText: "Register Now", buttonLink: "#", actionText: "Manage" },
      { title: "Free Fire World Series", game: "Free Fire", platform: "Mobile", status: "Live", players: "32/32", tags: [{type: "purple", text: "Squad"}, {type: "dark", "text": "Online"}], image: "free fire.jpg", statusText: "Day 2 - Finals", isLive: true, buttonText: "Watch Live", buttonLink: "#", actionText: "Manage" },
      { title: "Call of Duty Mobile Champs", game: "Call of Duty", platform: "Mobile", status: "Upcoming", players: "8/16", tags: [{type: "purple", text: "5v5"}, {type: "dark", text: "Online"}], image: "call of duty.jpg", statusText: "Qualifiers starting", isLive: false, buttonText: "Register Now", buttonLink: "#", actionText: "Manage" }
    ]);
    console.log('Database seeded with 6 default tournaments.');


    // Admin User Seed 
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      console.log('No users found. Creating default admin user...');
      const adminPassword = await bcrypt.hash('admin123', 10);
      await User.create({
        email: 'admin@example.com',
        password: adminPassword,
        role: 'admin'
      });
      console.log('Default admin user created: admin@example.com / admin123');
    }

  } catch (err) {
    console.error('Error seeding database:', err);
  }
}