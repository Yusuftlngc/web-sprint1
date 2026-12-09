
import mongoose from "mongoose";
import Event from "../models/event-model.js";
import { todayStart } from "../utils/date.js";

const KORUNAN_ALANLAR = [
  "_id",
  "createdAt",
  "updatedAt",
  "__v",
  "owner",
];

function notFound(res) {
  return res.status(404).json({
    error: { message: "Event not found" },
  });
}

function handleError(err, res, next) {
  if (
    err.name === "ValidationError" ||
    err.name === "CastError"
  ) {
    return res.status(400).json({
      error: { message: err.message },
    });
  }

  next(err);
}

// GET /events
export async function getEvents(req, res, next) {
  try {
    const { category, search } = req.query;
    const filter = {};

    if (typeof category === "string" && category) {
      filter.category = category;
    }

    if (typeof search === "string" && search) {
      const guvenli = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter.title = {
        $regex: guvenli,
        $options: "i",
      };
    }

    const events = await Event.find(filter).sort({
      date: 1,
    });

    res.json(events);
  } catch (err) {
    next(err);
  }
}

// GET /events/:id
export async function getEventById(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return notFound(res);
    }

    const event = await Event.findById(req.params.id);

    if (!event) return notFound(res);

    res.json(event);
  } catch (err) {
    next(err);
  }
}

// POST /events
export async function createEvent(req, res, next) {
  try {
    const event = await Event.create({ ...(req.body ?? {}), owner: req.user.id });

    res.status(201).json(event);
  } catch (err) {
    handleError(err, res, next);
  }
}

// PATCH /events/:id
export async function updateEvent(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return notFound(res);
    }

    const event = await Event.findById(req.params.id);
    if (!event) return notFound(res);
    if (!event.owner?.equals(req.user.id)) {
      return res.status(403).json({ error: { message: "Forbidden" } });
    }

    const body = req.body ?? {};

    if (Object.keys(body).length === 0) {
      return res.status(400).json({
        error: { message: "Body is empty" },
      });
    }

    const korunan = Object.keys(body).filter((k) =>
      KORUNAN_ALANLAR.includes(k)
    );

    if (korunan.length > 0) {
      return res.status(400).json({
        error: {
          message: `${korunan.join(", ")} cannot be changed`,
        },
      });
    }

    const izinli = [
      "title",
      "category",
      "date",
      "time",
      "location",
      "capacity",
      "description",
      "image",
    ];

    if (Object.keys(body).some((k) => !izinli.includes(k))) {
      return res.status(400).json({
        error: { message: "Invalid update field" },
      });
    }

    event.set(body);
    await event.save();

    res.json(event);
  } catch (err) {
    handleError(err, res, next);
  }
}

// DELETE /events/:id
export async function deleteEvent(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return notFound(res);
    }

    const event = await Event.findById(req.params.id);
    if (!event) return notFound(res);
    if (!event.owner?.equals(req.user.id)) {
      return res.status(403).json({ error: { message: "Forbidden" } });
    }
    await event.deleteOne();

    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

// GET /events/upcoming
export async function getUpcomingEvents(req, res, next) {
  try {
    const events = await Event.find({
      date: { $gte: todayStart() },
    }).sort({
      date: 1,
      time: 1,
    });

    res.json(events);
  } catch (err) {
    next(err);
  }
}
