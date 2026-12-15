import { Button, Modal } from 'react-bootstrap';

export default function ConfirmModal({ show, title, body, confirmLabel = 'Delete', variant = 'danger', onConfirm, onHide, busy }) {
  return (
    <Modal show={show} onHide={onHide} centered size="sm">
      <Modal.Header closeButton><Modal.Title as="h5">{title}</Modal.Title></Modal.Header>
      <Modal.Body className="text-body-secondary">{body}</Modal.Body>
      <Modal.Footer>
        <Button variant="link" className="text-body-secondary" onClick={onHide}>Cancel</Button>
        <Button variant={variant} onClick={onConfirm} disabled={busy}>{busy ? 'Working…' : confirmLabel}</Button>
      </Modal.Footer>
    </Modal>
  );
}
