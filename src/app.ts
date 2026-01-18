import express from 'express';
import morgan from 'morgan';
import dotenv from 'dotenv';
import playlistRoutes from './routes/playlist.routes';


dotenv.config();
const app  = express();

app.use(express.json());
app.use(morgan("combined"))

app.use('/api/playlists', playlistRoutes);



export default app;
