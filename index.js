const express = require('express');
const path = require('path');
const {open} = require('sqlite')
const sqlite3 = require('sqlite3');
const bcrypt = require('bcrypt')
const app = express();
app.use(express.json()); // MUST be added to parse JSON body


const dbPath = path.join(__dirname, 'user.db')

let db = null
const initializeDBAndServer = async() => {
    try {
        db = await open({
            filename: dbPath,
            driver: sqlite3.Database,
        })
        await db.exec(`
            CREATE TABLE IF NOT EXISTS user (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL UNIQUE,
                password TEXT NOT NULL
            )
        `)
        app.listen(3000, () => {
            console.log("Server Running at http://localhost:3000/");
            // console.log("user table created successfully")
        })
    }
    catch (e) {
        console.log("DB Error:", e.message);
        process.exit(1)
    }
}

initializeDBAndServer()

//Register user API
app.post("/registration/", async (request, response) => {
  const { username, password } = request.body;
  const hashedPassword = await bcrypt.hash(password, 10);
  const selectUserQuery = `SELECT * FROM user WHERE username = '${username}'`;
  const dbUser = await db.get(selectUserQuery);
  console.log(dbUser)
  if (dbUser === undefined) {
    const createUserQuery = `
      INSERT INTO 
        user (username, password) 
      VALUES 
        (
          '${username}',
          '${hashedPassword}'
        )`;
    const dbResponse = await db.run(createUserQuery);
    const newUserId = dbResponse.lastID;
    response.status(201).send(`Created new user with ${newUserId}`);
  } else {
    response.status(400);
    response.send("User already exists");
  }
});


//Login user API
app.post("/login/", async (req, res) => {
  const {username,password} = req.body
  const selectUserQuery = `SELECT * FROM user WHERE username = '${username}'`
  const dbUser = await db.get(selectUserQuery)
  console.log(dbUser)
  if(dbUser === undefined) {
    res.status(404).send("invalid User");
  }
  else {
    const isPasswordMatched = await bcrypt.compare(password, dbUser.password)
    if(isPasswordMatched === true) {
      res.send("Login success")
    }
    else {
      res.status(400)
      res.send("Invalid Password")
    }
  }
})