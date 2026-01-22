require("dotenv").config();

if (!process.env.SESSION_SECRET) {
  throw new Error("❌ SESSION_SECRET missing in environment");
}

const axios = require("axios");
const express = require("express");
const mongoose = require("mongoose");
const methodOverride = require("method-override");
const path = require("path");
const expressLayouts = require("express-ejs-layouts");

// SESSION + FLASH
const session = require("express-session");
const MongoStore = require("connect-mongo").default;
const flash = require("connect-flash");

// AUTH
const passport = require("passport");
const LocalStrategy = require("passport-local");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const bcrypt = require("bcrypt");

const User = require("./models/user");

// ROUTES
const userRoutes = require("./routes/users");
const tripRoutes = require("./routes/trips");
const inventoryRoutes = require("./routes/inventory");
const profileRoutes = require("./routes/profile");

const Trip = require("./models/trip");

const wrapAsync = require("./utils/wrapAsync");
const ExpressError = require("./utils/ExpressError");

const app = express();

// ================= DATABASE =================
mongoose
  .connect(process.env.ATLASDB_URL)
  .then(() => console.log("✅ DB Connected"))
  .catch(err => {
    console.error("❌ MongoDB error:", err);
    process.exit(1);
  });

// ================= APP CONFIG =================
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(expressLayouts);
app.set("layout", "layouts/boilerplate");

// ================= TRUST PROXY =================
app.set("trust proxy", 1);

// ================= SESSION =================
const store = MongoStore.create({
  mongoUrl: process.env.ATLASDB_URL,
  crypto: {
    secret: process.env.SESSION_SECRET,
  },
  touchAfter: 24 * 3600,
});




store.on("error", (err) => {                // ✅ FIX
  console.log("ERROR in MONGO SESSION STORE", err);
});

app.use(
  session({
    store,
    name: "packyourbags.sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 1000 * 60 * 60 * 24
    }
  })
);

app.use(flash());

// ================= PASSPORT INIT =================
app.use(passport.initialize());
app.use(passport.session());

passport.use(
  new LocalStrategy(
    {
      usernameField: "identifier",
      passwordField: "password"
    },
    async (identifier, password, done) => {
      try {
        const query = { authProvider: "local" };

        if (identifier.includes("@")) {
          query.email = identifier.toLowerCase();
        } else {
          query.username = identifier;
        }

        const user = await User.findOne(query);

        if (!user) {
          return done(null, false, { message: "Invalid username/email or password" });
        }

        if (!user.isVerified) {
          return done(null, false, { message: "Please verify your email before logging in" });
        }

        const isValid = await bcrypt.compare(password, user.password);
        if (!isValid) {
          return done(null, false, { message: "Invalid username/email or password" });
        }

        return done(null, user);
      } catch (err) {
        return done(err);
      }
    }
  )
);

// ================= GOOGLE STRATEGY =================
if (
  process.env.GOOGLE_CLIENT_ID &&
  process.env.GOOGLE_CLIENT_SECRET &&
  process.env.GOOGLE_CALLBACK_URL
) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: process.env.GOOGLE_CALLBACK_URL
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails[0].value.toLowerCase();

          let user = await User.findOne({
            $or: [{ googleId: profile.id }, { email }]
          });

          if (!user) {
            user = await User.create({
              authProvider: "google",
              googleId: profile.id,
              email,
              displayName: profile.displayName,
              avatar: "avatar1",
              isVerified: true
            });
          }

          return done(null, user);
        } catch (err) {
          return done(err);
        }
      }
    )
  );
} else {
  console.warn("⚠️ Google OAuth disabled (missing env vars)");
}

// ================= SERIALIZATION =================
passport.serializeUser((user, done) => done(null, user.id));

passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (err) {
    done(err);
  }
});

// ================= MIDDLEWARE =================
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "public")));

// GLOBAL LOCALS
app.use((req, res, next) => {
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");
  res.locals.currentUser = req.user || null;
  next();
});

// ================= ROUTES =================
app.use("/", userRoutes);
app.use("/trips", tripRoutes);
app.use("/inventory", inventoryRoutes);
app.use("/profile", profileRoutes);

// ================= ROOT =================
app.get(
  "/",
  wrapAsync(async (req, res) => {
    if (req.isAuthenticated()) {
      const trips = await Trip.find({ owner: req.user._id });
      return res.render("home", { trips, weather: null });
    }
    res.render("landing");
  })
);

// ================= WEATHER =================
app.get(
  "/weather",
  wrapAsync(async (req, res) => {
    let weather = null;

    if (req.query.location) {
      const response = await axios.get(
        "https://api.openweathermap.org/data/2.5/weather",
        {
          params: {
            q: req.query.location,
            units: "metric",
            appid: process.env.OPENWEATHER_KEY
          }
        }
      );

      weather = {
        location: req.query.location,
        temp: response.data.main.temp,
        description: response.data.weather[0].description
      };
    }

    const trips = req.user
      ? await Trip.find({ owner: req.user._id })
      : [];

    res.render("home", { trips, weather });
  })
);

// ================= 404 =================
app.use((req, res, next) => {
  next(new ExpressError("Page Not Found", 404));
});

// ================= ERROR HANDLER =================
app.use((err, req, res, next) => {
  const { statusCode = 500, message = "Something went wrong" } = err;

  if (err.name === "CastError") {
    return res.status(400).render("error", { message: "Invalid ID" });
  }

  if (statusCode === 400) {
    req.flash("error", message);
    return res.redirect("back");
  }

  res.status(statusCode).render("error", { message });
});

// ================= SERVER =================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
