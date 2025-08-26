import { Box, Button, Container, Paper, Typography } from '@mui/material';
import { CloudUpload } from '@mui/icons-material';

export default function UploadPage() {
  return (
    <Container maxWidth="md">
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Upload PDF
        </Typography>
        <Typography color="text.secondary">
          Upload new PDF documents to the library
        </Typography>
      </Box>

      <Paper
        elevation={0}
        sx={{
          p: 4,
          border: '2px dashed',
          borderColor: 'divider',
          bgcolor: 'background.default',
          textAlign: 'center',
        }}
      >
        <input
          type="file"
          accept="application/pdf"
          style={{ display: 'none' }}
          id="pdf-upload"
          onChange={(e) => {
            // Handle file upload
            const file = e.target.files?.[0];
            if (file) {
              const formData = new FormData();
              formData.append('file', file);
              // Add your upload logic here
            }
          }}
        />
        <label htmlFor="pdf-upload">
          <Button
            component="span"
            variant="contained"
            size="large"
            startIcon={<CloudUpload />}
            sx={{ mb: 2 }}
          >
            Select PDF File
          </Button>
        </label>
        <Typography variant="body2" color="text.secondary">
          Maximum file size: 10MB
        </Typography>
      </Paper>
    </Container>
  );
}
